// The same wrist and hand model is used in the first-person view and on the other fighter.
export function createPlayers(T, scene, camera) {
  const ink = 0x101529, navy = 0x202e53, denim = 0x33477a, gold = 0xffc33e;
  const skin = 0xe69659, light = 0xffbe80, shade = 0xa95636, white = 0xfff6da;
  const primary = 'cloth', shadow = 'fold', edge = 'trim';
  const teams = [
    { cloth: 0xff681c, fold: 0xc8330d, trim: 0xffa932 },
    { cloth: 0x2899ff, fold: 0x1855c8, trim: 0x66edff },
  ];
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const vector = (x, y, z) => new T.Vector3(x, y, z);
  const yAxis = vector(0, 1, 0);
  const sides = [-1, 1];
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }

  // Batch all the geometry of each rigid bone into a single draw call.
  function part(parent, build, held = false) {
    const positions = [], colors = [], accents = [];
    const color = new T.Color();
    function panel(c, ...points) {
      const start = positions.length / 3;
      color.set(typeof c === 'string' ? teams[0][c] : c);
      for (let i = 2; i < points.length; i++) {
        for (const point of [points[0], points[i - 1], points[i]]) {
          positions.push(...point);
          colors.push(color.r, color.g, color.b);
        }
      }
      if (typeof c === 'string') accents.push([start, positions.length / 3, c]);
    }
    // Rings are [height, width radius, depth radius, optional x and z offsets].
    function shape(c, rings, count = 10, transform) {
      let prev;
      for (const [y, rx, rz = rx, x = 0, z = 0] of rings) {
        const ring = Array.from({ length: count }, (_, i) => {
          const angle = (i + 0.5) * Math.PI * 2 / count;
          const p = vector(x + rx * Math.cos(angle), y, z + rz * Math.sin(angle));
          if (transform) transform(p);
          return p.toArray();
        });
        if (prev) {
          for (let i = 0; i < count; i++) {
            const j = (i + 1) % count;
            panel(c, prev[i], ring[i], ring[j], prev[j]);
          }
        } else panel(c, ...ring);
        prev = ring;
      }
      panel(c, ...prev.reverse());
    }
    function band(c, y, top, rx, rz = rx, n = 10) {
      shape(c, [[y, rx, rz], [top, rx, rz]], n);
    }
    function rod(c, a, b, r, end = r, n = 8) {
      const start = vector(...a);
      const direction = vector(...b).sub(start);
      const length = direction.length();
      const q = new T.Quaternion().setFromUnitVectors(yAxis, direction.normalize());
      shape(c, [[0, r], [length, end]], n, p => p.applyQuaternion(q).add(start));
    }
    build({ shape, rod, band, panel });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.castShadow = !held;
    mesh.receiveShadow = !held;
    parent.add(mesh);
    if (accents.length) {
      mesh.userData.tint = slot => {
        const attr = geo.attributes.color;
        for (const [start, end, key] of accents) {
          color.set(teams[slot][key]);
          for (let i = start; i < end; i++) attr.setXYZ(i, color.r, color.g, color.b);
        }
        attr.needsUpdate = true;
      };
    }
    return mesh;
  }
  function team(root, slot) {
    slot = slot === 1 ? 1 : 0;
    if (root.userData.slot === slot) return;
    root.userData.slot = slot;
    root.traverse(o => o.userData.tint?.(slot));
  }

  function glove(parent, held) {
    part(parent, ({ shape, band }) => {
      // Wrapped arm, contrast stitching, wide wrist strap.
      // The cuff can pull clear of the frame when striking. Continue the
      // sleeve toward the elbow so the arm always runs off the screen.
      if (held) shape(primary, [[-.68,.096],[-.365,.082],[-.272,.068]]);
      shape(navy, [[-.275, .073], [-.19, .071], [-.064, .048], [0, .041]]);
      band(primary, -.28, -.185, .075);
      band(shadow, -.202, -.183, .076);
      band(gold, -.183, -.171, .072);
      for (let i = 0; i < 5; i++) {
        const r = .068 - i * .004, y = -.168 + i * .022;
        shape(i % 2 ? denim : navy, [[y, r], [y+.004, r+.001], [y+.022, r-.003]]);
      }
      shape(ink, [[-.071, .055], [-.062, .058], [-.004, .052], [.011, .046]]);
      shape(primary, [[-.06, .059], [-.012, .054]]);
      band(edge, -.029, -.02, .0565);
      band(gold, -.01, -.004, .053);
    }, held);
    const palm = group(parent);
    part(palm, ({ shape, panel }) => {
      shape(navy, [[0, .042, .045], [.061, .054, .069], [.102, .049, .067], [.114, .034, .058]]);
      // Raised plate on the back of the glove with a chevron insignia.
      shape(ink, [[.016,.012,.035,.036], [.049,.014,.06,.043], [.092,.012,.056,.042]], 8);
      for (const s of sides) {
        panel(primary, [.059,.04,0], [.054,.062,s*.043], [.054,.08,s*.042], [.059,.057,0]);
        panel(gold, [.059,.062,0], [.054,.084,s*.038], [.054,.091,s*.038], [.059,.069,0]);
      }
    }, held);
    const closed = part(palm, ({ rod }) => {
      // Four knuckles, leather half-fingers and exposed fingertips curled into the palm.
      for (let i = 0; i < 4; i++) {
        const z = .05 - .033 * i, y = [.119,.122,.118,.109][i], r = i === 3 ? .015 : .017;
        rod(denim, [.026,y-.032,z], [.028,y-.006,z], r+.001);
        rod(navy, [.033,y-.01,z], [.01,y+.003,z], r+.001);
        rod(ink, [.013,y+.003,z], [-.012,y+.003,z], r+.001);
        rod(light, [-.011,y+.003,z], [-.036,y-.003,z], r);
        rod(skin, [-.033,y-.001,z], [-.048,y-.019,z], r, r*.92);
        rod(shade, [-.048,y-.016,z], [-.043,y-.043,z], r*.93, r*.8);
      }
      rod(navy, [-.015,.03,.027], [-.035,.056,.057], .032,.026);
      rod(ink, [-.035,.056,.057], [-.054,.069,.053], .026,.023);
      rod(light, [-.054,.069,.053], [-.064,.083,.028], .022,.02);
      rod(skin, [-.064,.083,.028], [-.064,.088,.015], .02,.014);
    }, held);
    const open = part(palm, ({ rod }) => {
      for (let i=0;i<4;i++) {
        const z = .049 - i*.033, len = [.068,.075,.063,.046][i];
        rod(navy, [.008,.093,z], [.006,.123,z*1.18], .017, .016);
        rod(light,[.006,.122,z*1.18],[-.003,.113+len*.62,z*1.39],.015,.014);
        rod(skin,[-.003,.113+len*.62,z*1.39],[-.018,.113+len,z*1.53],.014,.011);
      }
      rod(ink,[-.014,.034,.024],[-.038,.054,.067],.03,.023);
      rod(light,[-.038,.054,.067],[-.057,.079,.098],.021,.014);
    }, held);
    parent.userData.cast = amount => {
      open.visible = amount > .4;
      closed.visible = !open.visible;
      palm.rotation.z = -amount * 1.05;
    };
  }

  const hands = group(camera);
  const fists = sides.map(side => {
    const wrist = group(hands);
    wrist.scale.x = side;
    glove(wrist, true);
    return wrist;
  });

  function makeFighter(local) {
    // Joint origins are in metres. Each fighter's local forward axis is -Z.
    const remote = group(scene);
    const hips = group(remote, 0, .905);
    const torso = group(hips);
    const head = group(torso, 0, .765, -.013);
    const sash = group(torso, .176, .05, .04);
    part(torso, ({ shape, band, rod }) => {
      shape(navy, [[-.072,.202,.125],[.12,.164,.107],[.43,.295,.151],[.53,.241,.129],[.57,.095,.105]]);
      band(skin,.54,.66,.087);
      band(ink,.505,.588,.115);
      band(gold,.575,.589,.116);
      for (const s of sides) {
        shape(primary, [[.05,.092,.134,s*.105],[.34,.106,.164,s*.177],
          [.49,.12,.143,s*.182],[.549,.098,.116,s*.175],[.564,.055,.086,s*.16]]);
        rod(shadow, [s*.023,.06,-.129], [s*.107,.518,-.136], .029, .045);
        rod(edge, [s*.017,.06,-.155], [s*.103,.531,-.172], .011, .012);
        rod(shadow, [s*.015,.067,.127], [s*.129,.52,.126], .027, .038);
      }
      band(ink,-.018,.102,.213,.166);
      band(gold,.003,.023,.216,.169);
      band(gold,.074,.084,.216,.169);
      rod(primary,[0,.045,-.155],[0,.045,-.181],.055,.045,6);
      rod(gold,[0,.045,-.181],[0,.045,-.19],.029,.028,4);
    });
    part(sash, ({ shape }) => {
      shape(primary, [[-.42,.033,.012,.073,.194],[-.19,.057,.014,.052,.074],[0,.052,.036]]);
      shape(gold, [[-.29,.03,.013,.129,.08],[-.16,.04,.017,.092,.05],[0,.042,.035]]);
    });
    part(head, ({ shape, rod, panel, band }) => {
      shape(light, [[-.172,.044,.067,0,-.057],[-.136,.107,.106,0,-.026],[-.048,.144,.145],
        [.079,.151,.151],[.155,.122,.133],[.185,.065,.062]], 12);
      for (const s of sides) {
        rod(skin,[.128*s,-.025,0],[.163*s,-.013,0],.034,.028);
        rod(gold,[.152*s,-.03,0],[.152*s,-.064,0],.01,.013);
        // Swept eyelids, ivory sclera, dark pupils, highlights and brows.
        const p = (x,y,d=0) => [s*x,y,-.15 + Math.max(0,x-.038)*.56 - d];
        panel(white,p(.012,-.002),p(.099,.02),p(.087,-.024),p(.035,-.033));
        rod(ink,p(.051,-.009,.004),p(.051,-.009,.009),.018);
        rod(white,p(.045,-.002,.01),p(.045,-.002,.013),.006);
        panel(ink,p(.009,.001,.012),p(.111,.034,.012),p(.096,.015,.012),p(.016,-.006,.012));
        panel(ink,p(.01,.018,.006),p(.084,.055,.006),p(.116,.052,.006),p(.023,.008,.006));
        panel(skin,p(.093,-.052),p(.12,-.044),p(.078,-.078));
      }
      panel(skin,[0,-.024,-.149],[-.016,-.063,-.146],[.008,-.067,-.17]);
      rod(shade,[-.029,-.099,-.139],[.033,-.093,-.14],.004);
      shape(ink, [[-.089,.13,.064,0,.064],[.049,.165,.169],[.16,.165,.162],[.229,.085,.096]]);
      band(primary,.06,.118,.174,.175,12);
      band(gold,.067,.079,.176,.176,12);
      for (const s of sides) {
        rod(ink,[s*.124,.107,-.055],[s*.136,-.052,-.073],.047,.008,5);
        for (let i=0; i<4; i++) {
          const z = i*.081-.125;
          rod(i%2 ? ink : navy, [s*.084,.14,z], [s*(.2+.024*i),.212-.044*i,z+.077],.079,.004,5);
        }
      }
      for (let i = -2; i <= 2; i++) {
        const x = .053*i, h = .329 - .046*Math.abs(i);
        rod(ink,[x,.174,.045],[x*1.54-.08,h,.143],.084,.003,6);
        rod(i===1 ? edge : navy,[x,.169,-.078],[x*1.54-.077,h+.028,-.033],.065,.002,5);
      }
      rod(navy,[-.068,.19,-.114],[-.14,.018,-.15],.064,.002,5);
      rod(ink,[.04,.191,-.123],[-.023,.051,-.181],.064,.002,5);
    });
    const limbs = sides.map(s => {
      const thigh = group(hips, s*.122, 0);
      const shin = group(thigh, 0, -.395);
      part(thigh, ({ shape }) => {
        shape(navy,[[-.428,.103,.112],[-.352,.122,.134],[-.23,.111,.126],
          [-.135,.135,.152],[-.044,.121,.136],[.042,.112,.112]]);
        shape(denim,[[-.373,.128,.132],[-.313,.098,.119],[-.27,.119,.139]]);
      });
      part(shin, ({ shape, band }) => {
        shape(navy,[[-.275,.084],[-.209,.121],[-.093,.139],[-.031,.112],[.04,.107]]);
        shape(primary,[[-.427,.084],[-.315,.091],[-.239,.108],[-.202,.116]]);
        band(ink,-.259,-.212,.114);
        band(gold,-.225,-.211,.119);
        band(ink,-.413,-.383,.095);
        shape(ink,[[-.5,.103,.168,0,-.067],[-.438,.103,.168,0,-.067],[-.371,.089,.094]]);
        shape(white,[[-.504,.105,.172,0,-.067],[-.479,.105,.172,0,-.067]]);
      });
      const arm = group(torso, s*.299, .47, 0);
      const forearm = group(arm, 0, -.307);
      const wrist = group(forearm, 0, -.26);
      wrist.rotation.set(Math.PI, s*.49, 0);
      wrist.scale.x = s;
      part(arm, ({ shape, band }) => {
        shape(skin,[[-.351,.053],[-.291,.076],[-.171,.092],[-.05,.088],[.042,.066]]);
        shape(primary,[[-.119,.112],[-.011,.125],[.056,.097],[.082,.042]]);
        band(shadow,-.142,-.111,.114);
        band(gold,-.138,-.126,.116);
      });
      glove(wrist,false);
      return { thigh, shin, arm, forearm, wrist, s };
    });

    remote.visible = false;
    const farCast = { weight: 0 }, target = vector(0, 0, 0);
    let remoteStride = 0, remoteRun = 0, remoteLift = 0, remoteFly = 0;
    let look = 0, strafe = 0, forward = 1, block = 0;
    function animate(dt,t,other,action,impact,blocking) {
      const ease = 1 - Math.exp(-14*dt);
      team(remote,other.slot);
      if (!local) nameplate(other.name, other.slot);
      target.set(other.x,other.y,other.z);
      const snap = !remote.visible || remote.position.distanceToSquared(target) > 9;
      block = lerp(block, Number(!!blocking), snap ? 1 : 1 - Math.exp(-26*dt));
      remote.visible = true;
      const dx = target.x - remote.position.x, dz = target.z - remote.position.z;
      const distance = Math.hypot(dx,dz);
      if (!snap && distance > .0001) {
        const yaw = other.yaw;
        const side = (dx*Math.cos(yaw)-dz*Math.sin(yaw))/distance;
        const ahead = -(dx*Math.sin(yaw)+dz*Math.cos(yaw))/distance;
        strafe += (side-strafe)*ease;
        forward += (ahead-forward)*ease;
      }
      const blend = snap ? 1 : 1 - Math.exp(-24*dt);
      remote.position.lerp(target, local ? 1 : blend);
      const turn = other.yaw - remote.rotation.y;
      remote.rotation.y = local || snap ? other.yaw : remote.rotation.y + Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
      const attack = punch(action);
      cast(farCast,action,dt);
      remoteFly += (Number(!!other.flying)-remoteFly)*ease;
      const flinch = recoil(impact);
      const twist = attack.side*(.44*attack.reach - .16*attack.load);
      look += (clamp(other.pitch,-.85,.85) - look)*blend;
      head.rotation.x = look + .18*attack.reach + .19*flinch;
      head.rotation.y = -twist;
      remoteRun += (clamp(other.speed/7,0,1)-remoteRun)*blend;
      remoteLift += ((other.grounded ? 0 : 1)-remoteLift)*ease;
      remoteStride += dt*(6+remoteRun*7);
      const swing = Math.sin(remoteStride)*remoteRun*(1-remoteLift);
      const glide = remoteFly*(1-Math.max(attack.guard,farCast.weight,block));
      const tilt = glide*(.12+.56*remoteRun);
      head.rotation.x += tilt*.88;
      hips.rotation.x = -tilt;
      hips.rotation.z = -.075*strafe*remoteRun;
      hips.position.y = .905 + .068*Math.abs(swing);
      torso.rotation.x = -.14*remoteRun - .085*remoteLift - .23*attack.reach + .32*flinch;
      torso.rotation.y = (.19*swing + .03*Math.sin(t*2))*(1-attack.reach) + twist;
      torso.position.y = .008*Math.sin(t*2.9);
      sash.rotation.x = -remoteRun*.66 + Math.sin(t*4)*.12;
      for (const { thigh,shin,arm,forearm,wrist,s } of limbs) {
        const strike = s === attack.side;
        const reach = strike ? attack.reach : 0;
        const guard = strike ? attack.load : attack.guard;
        thigh.rotation.z = s*(.155-.083*remoteRun)+s*.34*strafe*swing;
        thigh.rotation.x = .11+s*.71*swing*forward+.2*remoteRun+(.62+s*.28)*remoteLift;
        shin.rotation.x = -.24-.79*Math.max(0,s*Math.cos(remoteStride))*remoteRun-.63*remoteLift;
        thigh.rotation.x = lerp(thigh.rotation.x, -.06 + s*.19, remoteFly);
        shin.rotation.x = lerp(shin.rotation.x,-.34-s*.14,remoteFly);
        arm.rotation.z = s*lerp(.36+.4*remoteLift+.23*flinch, .13, reach);
        arm.rotation.x = lerp(.15-s*.77*swing+.05*Math.sin(t*2.9)+.51*guard, 1.99+look+.14*remoteRun, reach);
        arm.rotation.y = s*.31*(1-reach);
        forearm.rotation.x = lerp(1.4-.43*remoteRun+.08*Math.sin(t*2.9+s)+.58*guard, .15, reach);
        forearm.rotation.z = -s*(.19+.26*guard)*(1-reach);
        wrist.rotation.y = s*(.49+.86*reach);
        arm.rotation.x = lerp(arm.rotation.x,.14-remoteRun*.85,glide);
        forearm.rotation.x = lerp(forearm.rotation.x,.38,glide);
        const w = farCast.side && farCast.side !== s ? 0 : farCast.weight;
        wrist.userData.cast(w*(1-block));
        if (w) {
          const f = farCast.fire;
          const high = farCast.kind === 'masenko', cross = farCast.kind === 'galick';
          const shoulder = high ? 2.52 : cross ? .86+s*.42 : .19;
          arm.rotation.x = lerp(arm.rotation.x,lerp(shoulder,1.66+look+.14*remoteRun,f),w);
          arm.rotation.z = lerp(arm.rotation.z,s*lerp(high ? .15 : .34,-.24,f),w);
          arm.rotation.y = lerp(arm.rotation.y,0,w);
          forearm.rotation.x = lerp(forearm.rotation.x,lerp(high ? .64 : 1.53,.18,f),w);
          forearm.rotation.z = lerp(forearm.rotation.z,-s*lerp(.92,.065,f),w);
          wrist.rotation.y = lerp(wrist.rotation.y,s*lerp(high ? 1.32 : -.80,-1.32,f),w);
        }
        // Cross the forearms in front of the chin, one slightly farther out.
        arm.rotation.x = lerp(arm.rotation.x,1.58+.14*remoteRun+.08*flinch,block);
        arm.rotation.y = lerp(arm.rotation.y,0,block);
        arm.rotation.z = lerp(arm.rotation.z,-s*.71,block);
        forearm.rotation.x = lerp(forearm.rotation.x,2.11+s*.29,block);
        forearm.rotation.z = lerp(forearm.rotation.z,-s*.55,block);
        wrist.rotation.y = lerp(wrist.rotation.y,s*.82,block);
      }
    }
    return { root:remote, animate };
  }
  const avatar = makeFighter(true), opponent = makeFighter(false);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const label = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  label.scale.set(2.16,.405,1);
  label.position.y = 2.28;
  opponent.root.add(label);
  let labelKey;
  function nameplate(name, slot) {
    const key = slot + '/' + name;
    if (labelKey === key) return;
    labelKey = key;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,512,96);
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = Math.min(ctx.measureText(name).width, 420) + 78;
    const left = (512-w)/2;
    ctx.fillStyle = 'rgba(10,19,44,.9)';
    ctx.beginPath();
    ctx.roundRect(left,9,w,78,18);
    ctx.fill();
    ctx.fillStyle = slot === 1 ? '#66edff' : '#ffa932';
    ctx.beginPath();
    ctx.arc(left+27,48,10,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(name,269,51,420);
    texture.needsUpdate = true;
  }

  const clamp = T.MathUtils.clamp;
  const { smoothstep, lerp } = T.MathUtils;
  // A short load, a fast straight and a slower pull back to guard.
  // Use time since the swing started, independent of the render frame rate.
  function punch(action) {
    if (!action || (action.kind && action.kind !== 'punch') || action.age >= .34)
      return { side: 0, load: 0, reach: 0, guard: 0 };
    const { side, age } = action;
    const load = smoothstep(age, 0, .035) * (1 - smoothstep(age, .035, .09));
    const reach = smoothstep(age, .035, .115) * (1 - smoothstep(age, .155, .335));
    const guard = smoothstep(age, 0, .09) * (1 - smoothstep(age, .18, .34));
    return { side, load, reach, guard };
  }
  function recoil(age = Infinity) {
    return smoothstep(age, 0, .042) * (1 - smoothstep(age, .045, .28));
  }
  // Retain the last charge pose briefly so hands can settle after releasing fire.
  const nearCast = { weight: 0 };
  function cast(pose, action, dt) {
    if (action?.kind === 'ki') {
      pose.kind = 'ki';
      pose.side = action.side;
      pose.fire = 1;
      pose.weight = smoothstep(action.age,0,.085)*(1-smoothstep(action.age,.16,.32));
    } else if (['kame','galick','masenko'].includes(action?.kind)) {
      pose.kind = action.kind;
      pose.side = 0;
      pose.weight = smoothstep(action.age,0,.18);
        pose.fire = action.firing ? smoothstep(action.fireAge ?? .1,0,.085) : 0;
    } else pose.weight = Math.max(0,pose.weight - dt*7);
  }
  function viewCast(wrist, s, pose, fly, t) {
    const {position:p, rotation:r} = wrist;
    const blend = (w,x,y,z,ax,ay,az) => {
      p.x = lerp(p.x,x,w);
      p.y = lerp(p.y,y,w);
      p.z = lerp(p.z,z,w);
      r.x = lerp(r.x,ax,w);
      r.y = lerp(r.y,s*ay,w);
      r.z = lerp(r.z,s*az,w);
    };
    blend(fly,s*.29,-.217+.015*Math.sin(t*4+s),-.51,-1.04,-.94,.44);
    const w = pose.side && pose.side !== s ? 0 : pose.weight;
    wrist.userData.cast(w);
    if (!w) return;
    const charge = w*(1-pose.fire);
    if (pose.kind === 'masenko') {
      blend(charge,s*.191,.172,-.405,-.43,-1.15,1.92);
    } else if (pose.kind === 'galick') {
      blend(charge,s*.184,-.185+s*.085,-.462,-.74,-1.7,.91+s*.46);
    } else {
      blend(charge,s*.210+.115,-.212+s*.038,-.42,-.33,-.62,1.05);
    }
    const tremor = .006*Math.sin(t*52+s);
    const fire = w*pose.fire;
    blend(fire,s*(.189+tremor),-.126+tremor,-.546,-1.03,-1.04,.71);
  }
  let stride = 0, run = 0, lift = 0;
  let fly = 0, block = 0;
  hands.visible = false;
  function update(dt, t, self, other, menu, combat) {
    const third = !!combat?.thirdPerson;
    hands.visible = !menu && !combat?.dead && !third;
    if (!menu && third && !combat?.dead) {
      avatar.animate(dt,t,self,combat.local,combat.hurt,combat.guard);
    } else avatar.root.visible = false;
    if (menu) {
      opponent.root.visible = false;
      nearCast.weight = fly = block = 0;
      return;
    }
    team(hands,self.slot);
    const ease = 1 - Math.exp(-14*dt);
    run += (clamp(self.speed/8,0,1)-run)*ease;
    lift += ((self.grounded ? 0 : 1)-lift)*ease;
    stride += dt * (6+run*7);
    // Keep the viewmodel's framing stable as sprint zoom or field of view changes.
    const zoom = Math.tan(camera.fov*Math.PI/360) / Math.tan(Math.PI/5);
    // Scaling the whole rig about the eye keeps it inside the collision radius.
    hands.scale.set(zoom,zoom,1).multiplyScalar(.34);
    const aspect = clamp(camera.aspect,.65,2.4);
    const local = punch(combat?.local);
    const hurt = recoil(combat?.hurt);
    cast(nearCast,combat?.local,dt);
    fly += (Number(!!self.flying) - fly)*ease;
    block = lerp(block,Number(!!combat?.guard),1 - Math.exp(-26*dt));
    for (let i=0; i<2; i++) {
      const s = sides[i], wrist = fists[i];
      const swing = run * Math.sin(stride) * s * (1-lift);
      const breath = Math.sin(t*2.9 + s*.6);
      const strike = s === local.side;
      const reach = strike ? local.reach : 0;
      const load = strike ? local.load : 0;
      const guard = strike ? 0 : local.guard;
      const arc = reach * (1 - reach);
      wrist.position.set(
        s*(lerp(.181*aspect + .01*breath + .022*swing, .13, reach) + .024*load - .045*guard + .027*hurt),
        lerp(-.251 + .009*breath + .035*swing - .031*run + .045*lift - s*.009, -.091, reach)
          + .048*guard + .055*arc - .025*load - .05*hurt,
        lerp(-.427 + .04*swing + .007*breath, -.55, reach) + .037*load + .025*guard
      );
      wrist.rotation.set(
        lerp(-.45 - .33*swing + .24*lift, -.95, reach) + .24*guard + .12*load,
        -s*(.95 + .54*reach - .19*load),
        s*lerp(.74 + .13*swing + .03*breath - .18*guard, .76, reach), 'ZXY'
      );
      viewCast(wrist,s,nearCast,fly*(1-local.guard),t);
      if (block > .001) {
        const p = wrist.position, r = wrist.rotation;
        p.x = lerp(p.x,-s*.118,block);
        p.y = lerp(p.y,-.081+.006*breath+.018*hurt,block);
        p.z = lerp(p.z,-.48+s*.044+.03*hurt,block);
        r.x = lerp(r.x,-.17,block);
        r.y = lerp(r.y,-s*.78,block);
        r.z = lerp(r.z,s*.83,block);
        if (block > .4) wrist.userData.cast(0);
      }
    }
    // Don't fill the whole screen with the inside of a head when crossing paths.
    if (!other || Math.hypot(camera.position.x-other.x, camera.position.y-other.y-1.65, camera.position.z-other.z) < .52) {
      opponent.root.visible = false;
      return;
    }
    opponent.animate(dt,t,other,combat?.remote,combat?.landed,combat?.remoteGuard);
  }
  return { update };
}
