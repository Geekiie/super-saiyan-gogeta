"""Measure a supplied PCM WAV on its original timeline, without changing the file.

    python tools/haven/analyze_audio.py path/to/score.wav --pulse 500 --origin 12

Optional transient audit using a chart JSON file or standard input:

    node --input-type=module -e "import {chart} from './game/haven/bellhart.js'; console.log(JSON.stringify(chart))" |
      python tools/haven/analyze_audio.py path/to/score.wav --chart -

Requires numpy and scipy. Attack suggestions are for human review. This tool
never creates notes or assigns lanes. Times and offsets are in milliseconds.
"""

import argparse
import json
from pathlib import Path
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile


def analyze(file):
    try:
        rate, data = wavfile.read(file, mmap=True)
    except ValueError:
        # scipy cannot memory-map packed 24-bit masters.
        rate, data = wavfile.read(file)
    if data.dtype.kind not in 'fi':
        raise ValueError('Use floating point or signed PCM.')
    if rate < 8000 or len(data) < rate / 100:
        raise ValueError('Use at least 10 ms of audio at 8 kHz or higher.')
    scale = 1 if data.dtype.kind == 'f' else 2 ** (8 * data.itemsize - 1)
    # A 1 ms grid and short overlapping Hann windows. A wider window
    # predicts bright percussion too early. Process bounded chunks so
    # a long recording never allocates a full spectrogram.
    hop = max(1, round(rate / 1000))
    size = 2 ** round(np.log2(rate * .010))
    step = hop * 1000 / rate
    frames = np.arange(0, len(data), hop)
    times = frames * 1000 / rate
    flux = np.zeros((len(frames), 3))
    freq = np.fft.rfftfreq(size, d=1/rate)
    window = np.hanning(size).astype('f')
    bands = [np.searchsorted(freq, f) for f in [0, 220, 2400]]
    bands.append(len(freq))
    for first in range(0, len(frames), 512):
        base = frames[first] - size // 2
        end = min(len(frames), first + 512)
        stop = frames[end - 1] + size // 2
        raw = data[max(0, base):stop].astype('f') / scale
        if raw.ndim > 1:
            raw = np.mean(raw, axis=1)
        if base < 0 or stop > len(data):
            raw = np.pad(raw, (max(0, -base), max(0, stop - len(data))))
        blocks = np.lib.stride_tricks.sliding_window_view(raw, size)[::hop]
        power = np.abs(np.fft.rfft(blocks * window))
        levels = np.log1p(power * (16_000 / size))
        if first == 0:
            previous = np.zeros((1, levels.shape[1]))
        change = np.maximum(0, np.diff(levels, axis=0, prepend=previous))
        previous = levels[-1:]
        for i in range(3):
            flux[first:end, i] = change[:, bands[i]:bands[i+1]].sum(axis=1)

    # Keep the bands for inspecting individual voices. Follow audible
    # treble attacks with a short smoothing kernel for the overall pulse.
    kernel = np.hanning(8)
    kernel /= kernel.sum()
    measure = np.convolve(flux.sum(axis=1), kernel, mode='same')
    measure /= max(np.percentile(measure, 99), 1e-5)
    flux /= np.maximum(np.percentile(flux, 99, axis=0), 1e-5)
    centered = measure - measure.mean()
    acf = signal.correlate(centered, centered)[len(measure)-1:]
    repeats = signal.find_peaks(acf, distance=.05 * rate / hop)[0]
    periods = sorted((i for i in repeats if 140 <= i*step <= 5000),
                     key=lambda i: acf[i], reverse=True)[:10]
    return times, flux, measure, [round(i*step) for i in periods]


def audit(chart, times, measure, window=90):
    """Compare authored instants against nearby transients without snapping."""
    anchors = sorted({n[field] for n in chart['notes']
                      for field in ('time', 'end') if n.get(field) is not None})
    if not anchors:
        raise ValueError('Chart contains no attacks.')
    offsets = []
    print('Review if more than 10 ms away from the strongest nearby attack:')
    for time in anchors:
        if not np.isfinite(time) or not 0 <= time < times[-1] + times[1]:
            raise ValueError(f'Note at {time} ms falls outside the recording.')
        lo = times.searchsorted(time-window)
        hi = times.searchsorted(time+window, side='right')
        i = lo + measure[lo:hi].argmax()
        diff = times[i] - time
        if measure[i] < .05:
            print(f'{time:8.1f} ms   no clear attack')
            continue
        offsets.append(abs(diff))
        if abs(diff) > 10:
            local = signal.find_peaks(measure[lo:hi], distance=6,
                                      height=.65 * measure[i])[0] + lo
            detail = ''
            if len(local):
                j = min(local, key=lambda k: abs(times[k] - time))
                if i != j:
                    detail = (f'   secondary {times[j] - time:+.1f} ms'
                              f' ({measure[j]/measure[i]:.0%})')
            print(f'{time:8.1f} ms   peak {diff:+.1f} ms   strength {measure[i]:.2f}{detail}')
    close = sum(diff <= 10 for diff in offsets)
    print(f'{close}/{len(anchors)} distinct hits or releases within 10 ms '
          f'of the strongest attack in a {window} ms radius.')
    if offsets:
        print(f'Absolute difference: median {np.median(offsets):.1f} ms, '
              f'95th percentile {np.percentile(offsets, 95):.1f} ms.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recording', type=Path)
    parser.add_argument('--pulse', type=float, default=500)
    parser.add_argument('--origin', type=float, default=0)
    parser.add_argument('--subdivisions', type=int, default=2)
    parser.add_argument('--beats', type=int, default=4)
    parser.add_argument('--chart', help='Compare to a JSON chart. Use - for stdin.')
    args = parser.parse_args()
    if not np.isfinite(args.origin) or not np.isfinite(args.pulse):
        parser.error('Use finite pulse and origin values.')
    if min(args.pulse, args.subdivisions, args.beats) <= 0:
        parser.error('Use a positive pulse, subdivisions and beats.')
    times, _, measure, periods = analyze(args.recording)
    print('Pulse candidates (ms):', periods)
    if args.chart:
        raw = sys.stdin.read() if args.chart == '-' else Path(args.chart).read_text('utf-8-sig')
        audit(json.loads(raw), times, measure)
        return
    print('Nominal grid | strongest attack:relative strength, by subdivision')
    length = args.beats * args.pulse
    slot = args.pulse / args.subdivisions
    window = min(slot * .4, 90)
    for start in np.arange(args.origin, times[-1], length):
        columns = []
        for position in start + np.arange(args.beats*args.subdivisions) * slot:
            lo, hi = np.searchsorted(times, [position-window, position+window])
            if lo >= hi:
                columns.append(' ' * 11)
                continue
            i = lo + measure[lo:hi].argmax()
            columns.append(f'{times[i]:5.0f}:{measure[i]:4.2f}')
        print(f'{start:5.0f} | ' + '  '.join(columns))


if __name__ == '__main__':
    main()
