"""Keep the Bellhart performance on the band's original 120 BPM pulse.
Run from the repository root with the original PCM masters in output/haven-source.
This creates the master, encoded audio and timing report. No game files are changed.
"""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy import signal
from analyze_audio import analyze

folder=Path('output/haven-source')
def source(name):
    rate, pcm=wavfile.read(folder/name)
    assert rate==48000 and pcm.dtype==np.int16
    return pcm.astype(float)/32768

def ms(t):
    return round(t*48)

# Use linked stereo cuts, not rate changes. Search for a phase-coherent
# overlap in the decay of a beat. Keep the transient itself untouched.
def splice(x,left,right,lo,hi):
    window=ms(23)
    a=x[lo-left:hi-left]
    b=x[lo-right:hi-right]
    def rolling(y):
        p=np.cumsum(y.sum(axis=1))
        return p[window:]-p[:-window]
    diff=rolling((a-b)**2)
    norm=rolling(a*a+b*b)
    k=1+np.argmin(diff/(norm+.02)**.65)
    w=np.linspace(0,1,window)[:,None]
    corr=np.clip(1-diff[k-1]/(norm[k-1]+1e-9),0,1)
    result=((1-w)*a[k:k+window]+w*b[k:k+window])/np.sqrt(1-2*(1-corr)*w*(1-w))
    return np.concatenate([a[:k],result,b[k+window:]])

get_score="""import {chart} from './game/haven/bellhart.js'
import {arrange} from './game/haven/quantum.js'
console.log(JSON.stringify([chart,arrange(chart,{weapon:'daggers'}),arrange(chart,{weapon:'hammer'})]))"""
scores=json.loads(subprocess.check_output(['node','--input-type=module','-e',get_score]))
def stamps(parts):
    return sorted({n[k] for c in parts for n in c['notes'] for k in ('time','end') if k in n})

song=source('music-66s-07d5cce8dafd.wav')
# Sample 238 ms of intro silence out, then cut four whole repeated bars.
# Two stereo splices total. Never shift or stretch individual drum strokes.
intro,body,final=[-ms(leading) for leading in (238,8238,9238)]
a,b,c,d=map(ms,(7080,7210,54830,54970))
take=np.vstack((song[-intro:a-intro],splice(song,intro,body,a,b),
                song[b-body:c-body],splice(song,body,final,c,d),song[d-final:]))
mix=np.zeros_like(song)
mix[:len(take)]=take
# Foreground the quiet piano answer and leave an audible attack for
# releases through its rests. Reuse the isolated in-world brass bell.
bell=source('music-5s-30e0d94c4135.wav')
def ring(at,hz,level):
    strike=signal.resample_poly(bell[ms(246):ms(1270)],1119,hz,axis=0)
    strike[-ms(190):]*=np.linspace(1,0,ms(190))[:,None]
    idx=ms(at-6*1119/hz)
    mix[idx:idx+len(strike)]+=strike*level
for at,hz,gain in [(24512,990,1.4),(28512,990,1.4),
                   (26512,1320,1.4),(26762,1048,1.6),(27012,990,1.2),(27512,880,2.4),
                   (30512,1320,1.7),(30762,1048,1.5),(31012,990,1.3),(31512,880,2.3),
                   (55012,1320,3.0)]:
    ring(at,hz,gain)
# An eight-second piano reprise after the resolve, tapered under results.
mix[ms(55900):len(take)]*=np.linspace(1,0,len(take)-ms(55900))[:,None]
tail=song[ms(32236):ms(40230)].copy()
tail[:ms(12)]*=np.linspace(0,1,ms(12))[:,None]
tail[-ms(1100):]*=np.linspace(1,0,ms(1100))[:,None]
mix[ms(57000):ms(57000)+len(tail)]+=tail*.78
mix[:ms(6)]*=np.linspace(0,1,ms(6))[:,None]
mix*=10**(-5/20)
assert abs(mix).max()<.98
wav=folder/'bellhart-pulse.wav'
ogg=wav.with_suffix('.ogg')
wavfile.write(wav,48000,np.round(mix*32767).astype(np.int16))
def encode(src,*args):
    subprocess.run(['ffmpeg','-y','-v','error','-i',src,*args],check=True)
encode(wav,'-c:a','libvorbis','-q:a','5','-fflags','+bitexact',ogg)
test=folder/'bellhart-pulse-audit.wav'
encode(ogg,test)
_,_,flux,periods=analyze(test)
print('Strongest periods (ms)',periods)
for score in scores:
    hits=stamps([score])
    offsets=np.array([np.argmax(flux[t-90:t+91])-90 for t in hits])
    print(score['weapon'],len(hits),'strongest within 10 ms',sum(abs(offsets)<=10),'median, p95, max',np.percentile(abs(offsets),[50,95,100]))
    print([(t,int(offset)) for t,offset in zip(hits,offsets) if abs(offset)>10])
