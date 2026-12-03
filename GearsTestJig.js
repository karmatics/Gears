class GearsTestJig {

  constructor(THREE, pair, opts = {}) {
      this.THREE = THREE;
      this.opts = opts || {};
      this.group = new THREE.Group();
      this.group.name = 'GearsTestJigGroup';
      this.disposables = { geos: [], mats: [] };
      this.speedKnob = null;
      this.speedLedMat = null;
      this.maxSpeed = this.opts.maxSpeed || 1.5;
      this.bounds = null;

      this._build(pair, this.opts.mats || null, this.opts);
    }
  _regGeo(g) {
    this.disposables.geos.push(g);
    return g;
  }

  _regMat(m) {
    this.disposables.mats.push(m);
    return m;
  }

  _build(pair, sharedMats, opts = {}) {
        const THREE = this.THREE;
        const m = pair.mechanics;
        const uP = pair.pinionBasis.uP;
        const wP = pair.pinionBasis.wP;
        const yAxis = pair.pinionBasis.yAxis;
        const omitBaseBoard = Boolean(opts.omitBaseBoard);

        const oakWoodMat = this._regMat(new THREE.MeshStandardMaterial({ color: 0x7c4e2d, roughness: 0.72, metalness: 0.04 }));
        const walnutWoodMat = this._regMat(new THREE.MeshStandardMaterial({ color: 0x56341c, roughness: 0.76, metalness: 0.04 }));
        const castIronMat = this._regMat(new THREE.MeshStandardMaterial({ color: 0x242c38, roughness: 0.52, metalness: 0.72 }));
        const machinedAlumMat = this._regMat(new THREE.MeshStandardMaterial({ color: 0x7a8b9f, roughness: 0.30, metalness: 0.85 }));
        const motorShellMat = this._regMat(new THREE.MeshStandardMaterial({ color: 0x1b3a4b, roughness: 0.36, metalness: 0.62 }));
        const brassMat = sharedMats?.brass || this._regMat(new THREE.MeshStandardMaterial({ color: 0xc28e42, roughness: 0.25, metalness: 0.88 }));
        const boltMat = sharedMats?.bolt || this._regMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.20, metalness: 0.92 }));
        this.speedLedMat = this._regMat(new THREE.MeshStandardMaterial({
          color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5, roughness: 0.2
        }));

        // Dynamic base level clearing lowest ring gear tooth or offset pinion
        const baseY = Math.min(-(m.ringOuterR + 0.36), -(pair.offset + m.pHeelR + 0.42));
        const ringBrgX = m.ringBackX + 0.46;
        const ringPostX = m.ringBackX + 0.72;
        const motorZLocal = m.pHeelZ + 1.42;
        const pBrgZ = m.pHeelZ + 0.24;
        const pWoodZ = m.pHeelZ + 0.40;

        const rJournal = Math.max(0.24, m.ringBoreR * 0.42);
        const rCupOut = rJournal + 0.15;
        const ringCradleSpanZ = Math.max((rCupOut + 0.34) * 2, m.ringOuterR * 0.96);

        const pBrgOutR = m.pJournalR + 0.135;
        const pColH = Math.max(0.28, (-pair.offset) - baseY);
        const pWoodBaseW = Math.max(0.76, (pBrgOutR + 0.26) * 2.0);
        const pWoodRiserW = Math.max(0.56, (pBrgOutR + 0.18) * 2.0);

        // Compute exact footprint across ring gear, ring cradle, pinion, pinion cradle, and motor
        let minX = Math.min(m.ringToeX - 0.16, -0.35);
        let maxX = ringPostX + 0.42;
        let minZ = -(m.ringOuterR + 0.14);
        let maxZ = Math.max(m.ringOuterR + 0.14, ringCradleSpanZ * 0.5 + 0.10);

        const expandPinionPoint = (lx, lz) => {
          const wx = lx * wP.x + lz * uP.x;
          const wz = lx * wP.z + lz * uP.z;
          if (wx < minX) minX = wx;
          if (wx > maxX) maxX = wx;
          if (wz < minZ) minZ = wz;
          if (wz > maxZ) maxZ = wz;
        };

        const motorLen = 0.68;
        const motorHalfW = 0.42;
        [
          [-motorHalfW, m.pToeZ - 0.08],
          [motorHalfW, m.pToeZ - 0.08],
          [-pWoodBaseW * 0.5, pWoodZ - 0.22],
          [pWoodBaseW * 0.5, pWoodZ - 0.22],
          [-pWoodBaseW * 0.5, pWoodZ + 0.24],
          [pWoodBaseW * 0.5, pWoodZ + 0.24],
          [-motorHalfW, motorZLocal - 0.34],
          [motorHalfW, motorZLocal - 0.34],
          [-motorHalfW, motorZLocal + motorLen * 0.5 + 0.36],
          [motorHalfW, motorZLocal + motorLen * 0.5 + 0.36]
        ].forEach(([lx, lz]) => expandPinionPoint(lx, lz));

        // Reserve clean front-left corner for the speed/power console
        const consoleX = Math.min(minX + 0.28, -0.58);
        const consoleZ = Math.max(maxZ - 0.04, m.ringOuterR * 0.72);
        minX = Math.min(minX - 0.16, consoleX - 0.34);
        maxX += 0.16;
        minZ -= 0.16;
        maxZ = Math.max(maxZ + 0.16, consoleZ + 0.28);

        const plateW = maxX - minX;
        const plateD = maxZ - minZ;
        const centerX = 0.5 * (minX + maxX);
        const centerZ = 0.5 * (minZ + maxZ);

        this.bounds = { minX, maxX, minZ, maxZ, plateW, plateD, centerX, centerZ, baseY };

        const boltGeo = this._regGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 6));

        // Optional standalone base board (omitted when mounted on the Workshop table!)
        if (!omitBaseBoard) {
          const plateH = 0.26;
          const bedMesh = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(plateW, plateH, plateD)), oakWoodMat);
          bedMesh.position.set(centerX, baseY - plateH * 0.5, centerZ);
          this.group.add(bedMesh);

          const trimMesh = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(plateW + 0.06, 0.065, plateD + 0.06)), walnutWoodMat);
          trimMesh.position.set(centerX, baseY - plateH + 0.0325, centerZ);
          this.group.add(trimMesh);

          const bracketGeo = this._regGeo(new THREE.BoxGeometry(0.20, 0.045, 0.20));
          for (const fx of [minX + 0.18, maxX - 0.18]) {
            for (const fz of [minZ + 0.18, maxZ - 0.18]) {
              const brk = new THREE.Mesh(bracketGeo, castIronMat);
              brk.position.set(fx, baseY + 0.022, fz);
              const bolt = new THREE.Mesh(boltGeo, boltMat);
              bolt.position.set(fx, baseY + 0.055, fz);
              this.group.add(brk, bolt);
            }
          }
        }

        // Large Ring Gear Wooden Cradle Jig: scales dynamically with ringOuterR & ringBoreR
        const saddleBotY = -(rCupOut + 0.09);
        const woodH = Math.max(0.24, saddleBotY - baseY);
        const ringPlinthW = 0.62;
        const ringRiserW = 0.36;

        const ringBasePlinth = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(ringPlinthW, 0.13, ringCradleSpanZ)),
          walnutWoodMat
        );
        ringBasePlinth.position.set(ringPostX - 0.02, baseY + 0.065, 0);

        const ringWoodPost = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(ringRiserW, woodH, ringCradleSpanZ * 0.78)),
          oakWoodMat
        );
        ringWoodPost.position.set(ringPostX, baseY + woodH * 0.5, 0);
        this.group.add(ringBasePlinth, ringWoodPost);

        // Twin wooden buttress cheeks bracing the ring cradle along Z
        const cheekH = Math.max(0.18, woodH * 0.74);
        for (const sz of [-1, 1]) {
          const cheek = new THREE.Mesh(
            this._regGeo(new THREE.BoxGeometry(ringPlinthW * 0.86, cheekH, 0.12)),
            oakWoodMat
          );
          cheek.position.set(ringPostX - 0.02, baseY + 0.13 + cheekH * 0.5 - 0.04, sz * (ringCradleSpanZ * 0.40));
          const footBolt = new THREE.Mesh(boltGeo, boltMat);
          footBolt.position.set(ringPostX - 0.22, baseY + 0.145, sz * (ringCradleSpanZ * 0.42));
          this.group.add(cheek, footBolt);
        }

        // Cantilever cast-iron saddle reaching forward from ringPostX to grip the static bearing cup
        const armLen = (ringPostX - ringBrgX) + 0.28;
        const saddle = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(armLen, 0.13, (rCupOut + 0.16) * 2)),
          castIronMat
        );
        saddle.position.set(0.5 * (ringPostX + ringBrgX) + 0.02, saddleBotY + 0.055, 0);
        const clampRingGeo = this._regGeo(new THREE.TorusGeometry(rCupOut + 0.032, 0.038, 12, 36));
        clampRingGeo.rotateY(Math.PI / 2);
        const clampRing = new THREE.Mesh(clampRingGeo, machinedAlumMat);
        clampRing.position.set(ringBrgX, 0, 0);
        this.group.add(saddle, clampRing);

        for (const sz of [-1, 1]) {
          const ear = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(0.16, rCupOut + 0.12, 0.10)), castIronMat);
          ear.position.set(ringBrgX, -rCupOut * 0.45, sz * (rCupOut + 0.075));
          const earBolt = new THREE.Mesh(boltGeo, boltMat);
          earBolt.position.set(ringBrgX, 0.08, sz * (rCupOut + 0.075));
          this.group.add(ear, earBolt);
        }

        // Pinion & Motor Wooden Cradle Jig: scales dynamically with hypoid offset & shaft angle
        const pinionJig = new THREE.Group();
        pinionJig.position.set(0, -pair.offset, 0);
        const basisMat = new THREE.Matrix4().makeBasis(
          new THREE.Vector3(wP.x, wP.y, wP.z),
          new THREE.Vector3(yAxis.x, yAxis.y, yAxis.z),
          new THREE.Vector3(uP.x, uP.y, uP.z)
        );
        pinionJig.quaternion.setFromRotationMatrix(basisMat);

        const pWoodH = Math.max(0.18, pColH - (pBrgOutR + 0.08));
        const pBasePlinth = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(pWoodBaseW, 0.12, 0.42)),
          walnutWoodMat
        );
        pBasePlinth.position.set(0, -pColH + 0.06, pWoodZ);

        const pWoodBlock = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(pWoodRiserW, pWoodH, 0.28)),
          oakWoodMat
        );
        pWoodBlock.position.set(0, -pColH + pWoodH * 0.5, pWoodZ);

        const pSaddle = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry((pBrgOutR + 0.16) * 2.0, 0.12, 0.36)),
          castIronMat
        );
        pSaddle.position.set(0, -(pBrgOutR + 0.05), 0.5 * (pBrgZ + pWoodZ));

        const pCollar = new THREE.Mesh(
          this._regGeo(new THREE.TorusGeometry(pBrgOutR + 0.028, 0.038, 12, 32)),
          machinedAlumMat
        );
        pCollar.position.set(0, 0, pBrgZ);
        pinionJig.add(pBasePlinth, pWoodBlock, pSaddle, pCollar);

        // Pinion side cheeks & hold-down bolts
        const pCheekH = Math.max(0.14, pWoodH * 0.72);
        for (const sx of [-1, 1]) {
          const pCheek = new THREE.Mesh(
            this._regGeo(new THREE.BoxGeometry(0.10, pCheekH, 0.34)),
            oakWoodMat
          );
          pCheek.position.set(sx * (pWoodBaseW * 0.42), -pColH + 0.12 + pCheekH * 0.5 - 0.03, pWoodZ);
          const pFootBolt = new THREE.Mesh(boltGeo, boltMat);
          pFootBolt.position.set(sx * (pWoodBaseW * 0.42), -pColH + 0.135, pWoodZ + 0.14);
          pinionJig.add(pCheek, pFootBolt);
        }

        const couplerGeo = this._regGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20));
        couplerGeo.rotateX(Math.PI / 2);
        const coupler = new THREE.Mesh(couplerGeo, brassMat);
        coupler.position.set(0, 0, m.pHeelZ + 1.04);
        pinionJig.add(coupler);

        const motorR = 0.34;
        const motorBodyGeo = this._regGeo(new THREE.CylinderGeometry(motorR, motorR, motorLen, 24));
        motorBodyGeo.rotateX(Math.PI / 2);
        const motorBody = new THREE.Mesh(motorBodyGeo, motorShellMat);
        motorBody.position.set(0, 0, motorZLocal);
        pinionJig.add(motorBody);

        const finGeo = this._regGeo(new THREE.CylinderGeometry(motorR + 0.042, motorR + 0.042, 0.022, 24));
        finGeo.rotateX(Math.PI / 2);
        for (let f = -3; f <= 3; f++) {
          const fin = new THREE.Mesh(finGeo, machinedAlumMat);
          fin.position.set(0, 0, motorZLocal + f * 0.072);
          pinionJig.add(fin);
        }

        const endCapGeo = this._regGeo(new THREE.SphereGeometry(motorR, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
        endCapGeo.rotateX(Math.PI / 2);
        const endCap = new THREE.Mesh(endCapGeo, castIronMat);
        endCap.position.set(0, 0, motorZLocal + motorLen * 0.5);
        const jBox = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(0.22, 0.14, 0.22)), brassMat);
        jBox.position.set(0, motorR + 0.06, motorZLocal - 0.04);
        pinionJig.add(endCap, jBox);

        const mWoodH = Math.max(0.18, pColH - (motorR + 0.06));
        const motorBasePlinth = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(0.76, 0.11, 0.68)),
          walnutWoodMat
        );
        motorBasePlinth.position.set(0, -pColH + 0.055, motorZLocal);
        const motorFootWood = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(0.62, mWoodH, 0.54)),
          oakWoodMat
        );
        motorFootWood.position.set(0, -pColH + mWoodH * 0.5, motorZLocal);
        const motorSaddle = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(0.56, 0.14, 0.46)),
          castIronMat
        );
        motorSaddle.position.set(0, -(motorR + 0.02), motorZLocal);
        pinionJig.add(motorBasePlinth, motorFootWood, motorSaddle);

        // Wooden tie-beam connecting pinion bearing cradle and motor cradle along shaft axis
        const tieLen = Math.max(0.20, motorZLocal - pWoodZ);
        const tieBeam = new THREE.Mesh(
          this._regGeo(new THREE.BoxGeometry(0.46, 0.09, tieLen)),
          walnutWoodMat
        );
        tieBeam.position.set(0, -pColH + 0.045, 0.5 * (pWoodZ + motorZLocal));
        pinionJig.add(tieBeam);

        this.group.add(pinionJig);

        // Compact Speed & Power Console seated cleanly on the front-left corner
        const consoleGrp = new THREE.Group();
        consoleGrp.position.set(consoleX, baseY + 0.09, consoleZ);
        consoleGrp.rotation.y = 0.48;

        const consoleBox = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(0.52, 0.18, 0.38)), walnutWoodMat);
        consoleGrp.add(consoleBox);

        const faceGrp = new THREE.Group();
        faceGrp.position.set(0, 0.098, 0.01);
        faceGrp.rotation.x = -0.35;
        consoleGrp.add(faceGrp);

        const facePlate = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(0.46, 0.022, 0.32)), machinedAlumMat);
        faceGrp.add(facePlate);

        const ledArcGeo = this._regGeo(new THREE.TorusGeometry(0.10, 0.014, 8, 28, Math.PI * 1.45));
        ledArcGeo.rotateX(-Math.PI / 2);
        ledArcGeo.rotateY(Math.PI * 0.775);
        const ledArc = new THREE.Mesh(ledArcGeo, this.speedLedMat);
        ledArc.position.set(-0.07, 0.016, 0.01);
        faceGrp.add(ledArc);

        const knobGrp = new THREE.Group();
        knobGrp.position.set(-0.07, 0.036, 0.01);
        const knobMesh = new THREE.Mesh(this._regGeo(new THREE.CylinderGeometry(0.062, 0.070, 0.045, 20)), castIronMat);
        const pointerMesh = new THREE.Mesh(this._regGeo(new THREE.BoxGeometry(0.014, 0.014, 0.056)), this.speedLedMat);
        pointerMesh.position.set(0, 0.024, -0.024);
        knobGrp.add(knobMesh, pointerMesh);
        faceGrp.add(knobGrp);

        const pwrBtn = new THREE.Mesh(this._regGeo(new THREE.CylinderGeometry(0.052, 0.056, 0.038, 20)), this.speedLedMat);
        pwrBtn.position.set(0.12, 0.028, 0.01);
        faceGrp.add(pwrBtn);

        this.speedKnob = knobGrp;
        this.group.add(consoleGrp);

        this.group.traverse((obj) => { if (obj.isMesh) obj.userData.gearAction = 'openSettings'; });
        consoleGrp.traverse((obj) => { if (obj.isMesh) obj.userData.gearAction = 'toggleMotor'; });

        this.setSpeed(opts.angularSpeed !== undefined ? opts.angularSpeed : 0.35);
      }
  setSpeed(radPerSec) {
      const absSpd = Math.abs(Number(radPerSec || 0));
      const frac = Math.max(0, Math.min(1, absSpd / this.maxSpeed));
      if (this.speedKnob) {
        this.speedKnob.rotation.y = (0.5 - frac) * Math.PI * 1.45;
      }
      if (this.speedLedMat) {
        if (frac <= 0.01) {
          this.speedLedMat.color.setHex(0xef4444);
          this.speedLedMat.emissive.setHex(0xb91c1c);
          this.speedLedMat.emissiveIntensity = 0.65;
        } else if (frac < 0.5) {
          this.speedLedMat.color.setHex(0x38bdf8);
          this.speedLedMat.emissive.setHex(0x38bdf8);
          this.speedLedMat.emissiveIntensity = 1.0 + frac * 1.6;
        } else {
          this.speedLedMat.color.setHex(0xf59e0b);
          this.speedLedMat.emissive.setHex(0xf59e0b);
          this.speedLedMat.emissiveIntensity = 1.3 + frac * 1.8;
        }
      }
    }
  setVisible(vis) {
    this.group.visible = Boolean(vis);
  }

  dispose() {
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
    for (const g of this.disposables.geos) {
      try { g.dispose(); } catch (e) {}
    }
    for (const m of this.disposables.mats) {
      try { m.dispose(); } catch (e) {}
    }
    this.disposables.geos = [];
    this.disposables.mats = [];
    this.speedKnob = null;
    this.speedLedMat = null;
  }

  setEnvMap(envMap) {
      for (const m of this.disposables.mats) {
        if (m && m !== this.speedLedMat && m.metalness > 0.3) {
          m.envMap = envMap || null;
          m.envMapIntensity = envMap ? 1.15 : 1.0;
          m.needsUpdate = true;
        }
      }
    }
}

globalThis.GearsTestJig = GearsTestJig;
if (typeof window !== 'undefined') window.GearsTestJig = GearsTestJig;
if (typeof module !== 'undefined' && module.exports) module.exports = GearsTestJig;