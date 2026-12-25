import * as THREE from "three";

/**
 * A plain, hypothetical workshop built from simple shapes (no photographs):
 * concrete floor with a marked work bay, two-tone walls, a roll-up door,
 * fluorescent tubes, a workbench with a pegboard, a tool cabinet, tyres and
 * an oil drum. Walls and ceiling face inward, so from outside the room (top
 * view, far orbits) the camera sees straight through them.
 *
 * Frame: +x is the car's front, z across the car, y up; the car sits at the origin.
 */

const HALF_X = 9.6;
const HALF_Z = 9.4;
const HEIGHT = 4.2;
const DADO = 1.3; // height of the painted lower band of the walls

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}

/** Trowelled concrete: mottled grey with a few stains and saw-cut joints. */
function concrete() {
  return canvasTexture(
    1024,
    (g, s) => {
      g.fillStyle = "#8d8f90";
      g.fillRect(0, 0, s, s);
      // deterministic noise so captures stay stable
      let seed = 1310;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 9000; i++) {
        const v = 120 + Math.floor(rnd() * 40);
        g.fillStyle = `rgba(${v},${v},${v + 2},${0.05 + rnd() * 0.06})`;
        const r = 2 + rnd() * 18;
        g.beginPath();
        g.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 7; i++) {
        g.fillStyle = `rgba(60,58,54,${0.03 + rnd() * 0.04})`;
        g.beginPath();
        g.ellipse(rnd() * s, rnd() * s, 30 + rnd() * 90, 20 + rnd() * 60, rnd() * 3, 0, Math.PI * 2);
        g.fill();
      }
      // saw-cut joint along the tile edge (one tile ≈ 3.8 m with the repeat below)
      g.strokeStyle = "rgba(55,55,55,0.55)";
      g.lineWidth = 3;
      g.strokeRect(0, 0, s, s);
    },
    5,
  );
}

/** Perforated hardboard for the tool wall. */
function pegboard() {
  return canvasTexture(
    256,
    (g, s) => {
      g.fillStyle = "#b8956a";
      g.fillRect(0, 0, s, s);
      g.fillStyle = "#5e4a33";
      for (let y = 8; y < s; y += 16) for (let x = 8; x < s; x += 16) g.fillRect(x - 1.5, y - 1.5, 3, 3);
    },
    1,
  );
}

/** Horizontal ribs of a roll-up steel door. */
function rollerDoor() {
  return canvasTexture(
    256,
    (g, s) => {
      for (let y = 0; y < s; y += 16) {
        const grad = g.createLinearGradient(0, y, 0, y + 16);
        grad.addColorStop(0, "#c9ccce");
        grad.addColorStop(0.5, "#a9adb0");
        grad.addColorStop(1, "#7e8285");
        g.fillStyle = grad;
        g.fillRect(0, y, s, 16);
      }
    },
    1,
  );
}

export function buildWorkshop(): THREE.Group {
  const room = new THREE.Group();
  room.name = "workshop";
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    room.add(m);
    return m;
  };

  // floor
  const floor = add(
    new THREE.PlaneGeometry(HALF_X * 2, HALF_Z * 2).rotateX(-Math.PI / 2),
    std({ map: concrete(), roughness: 0.78, metalness: 0 }),
    0,
    -0.001,
    0,
  );
  floor.receiveShadow = true;

  // painted work-bay outline around the car
  const paint = std({ color: "#e0b326", roughness: 0.6 });
  const bayX = 3.0;
  const bayZ = 1.75;
  const w = 0.1;
  add(new THREE.PlaneGeometry(bayX * 2 + w, w).rotateX(-Math.PI / 2), paint, 0, 0.001, bayZ);
  add(new THREE.PlaneGeometry(bayX * 2 + w, w).rotateX(-Math.PI / 2), paint, 0, 0.001, -bayZ);
  add(new THREE.PlaneGeometry(w, bayZ * 2).rotateX(-Math.PI / 2), paint, bayX, 0.001, 0);
  add(new THREE.PlaneGeometry(w, bayZ * 2).rotateX(-Math.PI / 2), paint, -bayX, 0.001, 0);

  // walls: painted band below, white above (planes face into the room)
  const lower = std({ color: "#5f7a76", roughness: 0.7 });
  const upper = std({ color: "#e7e5df", roughness: 0.9 });
  const walls: [number, number, number, number][] = [
    // x, z, rotationY, length
    [0, HALF_Z, Math.PI, HALF_X * 2],
    [0, -HALF_Z, 0, HALF_X * 2],
    [HALF_X, 0, -Math.PI / 2, HALF_Z * 2],
    [-HALF_X, 0, Math.PI / 2, HALF_Z * 2],
  ];
  for (const [x, z, ry, len] of walls) {
    add(new THREE.PlaneGeometry(len, DADO), lower, x, DADO / 2, z, ry);
    add(new THREE.PlaneGeometry(len, HEIGHT - DADO), upper, x, DADO + (HEIGHT - DADO) / 2, z, ry);
  }

  // ceiling and fluorescent tubes
  add(
    new THREE.PlaneGeometry(HALF_X * 2, HALF_Z * 2).rotateX(Math.PI / 2),
    std({ color: "#cfd0cc", roughness: 0.95 }),
    0,
    HEIGHT,
    0,
  );
  const housing = std({ color: "#dfe0dc", roughness: 0.5 });
  const tube = std({ color: "#ffffff", emissive: "#f4f7ff", emissiveIntensity: 2.2 });
  for (const z of [-3, 0, 3]) {
    for (const x of [-4.5, 0, 4.5]) {
      add(new THREE.BoxGeometry(1.6, 0.06, 0.22), housing, x, HEIGHT - 0.25, z);
      for (const dz of [-0.05, 0.05])
        add(new THREE.CylinderGeometry(0.016, 0.016, 1.5, 10).rotateZ(Math.PI / 2), tube, x, HEIGHT - 0.3, z + dz);
    }
  }

  // roll-up door on the wall behind the car's rear
  const door = add(
    new THREE.PlaneGeometry(4.2, 3.4),
    std({ map: rollerDoor(), roughness: 0.45, metalness: 0.6 }),
    -HALF_X + 0.02,
    1.7,
    0,
    Math.PI / 2,
  );
  (door.material as THREE.MeshStandardMaterial).map!.repeat.set(1, 13);
  const frame = std({ color: "#3b3f43", roughness: 0.6, metalness: 0.4 });
  add(new THREE.BoxGeometry(0.12, 3.5, 0.12), frame, -HALF_X + 0.06, 1.75, 2.16);
  add(new THREE.BoxGeometry(0.12, 3.5, 0.12), frame, -HALF_X + 0.06, 1.75, -2.16);
  add(new THREE.BoxGeometry(0.4, 0.4, 4.5), frame, -HALF_X + 0.2, 3.62, 0);

  // workbench with a pegboard on the far wall (car's right side)
  const zWall = HALF_Z;
  const wood = std({ color: "#8a6a45", roughness: 0.75 });
  const steel = std({ color: "#4d5257", roughness: 0.55, metalness: 0.5 });
  add(new THREE.BoxGeometry(3.0, 0.06, 0.75), wood, 1.5, 0.9, zWall - 0.4);
  for (const x of [0.1, 2.9])
    for (const dz of [-0.7, -0.1]) add(new THREE.BoxGeometry(0.05, 0.88, 0.05), steel, x, 0.44, zWall + dz);
  add(new THREE.BoxGeometry(2.9, 0.04, 0.6), steel, 1.5, 0.18, zWall - 0.4);
  add(new THREE.PlaneGeometry(3.0, 1.2), std({ map: pegboard(), roughness: 0.85 }), 1.5, 1.65, zWall - 0.01, Math.PI);
  // tool silhouettes on the board: spanners and screwdrivers as flat bars
  const tool = std({ color: "#9aa1a7", roughness: 0.35, metalness: 0.8 });
  for (let i = 0; i < 10; i++) {
    const len = 0.16 + (i % 5) * 0.04;
    add(new THREE.BoxGeometry(0.025, len, 0.012), tool, 0.35 + i * 0.12, 1.85 - len / 2, zWall - 0.03);
  }
  const red = std({ color: "#a8261f", roughness: 0.45, metalness: 0.2 });
  for (let i = 0; i < 6; i++)
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), red, 1.75 + i * 0.13, 1.38, zWall - 0.03);
  // vice on the bench
  add(
    new THREE.BoxGeometry(0.22, 0.16, 0.14),
    std({ color: "#2f5d8a", roughness: 0.5, metalness: 0.4 }),
    0.45,
    1.01,
    zWall - 0.6,
  );

  // rolling tool cabinet
  const cab = new THREE.Group();
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.46), red);
  cabBody.position.y = 0.55;
  cab.add(cabBody);
  for (let i = 0; i < 5; i++) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.015, 0.02), tool);
    handle.position.set(0, 0.25 + i * 0.17, -0.24);
    cab.add(handle);
  }
  for (const [x, z] of [
    [-0.3, -0.18],
    [0.3, -0.18],
    [-0.3, 0.18],
    [0.3, 0.18],
  ]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12).rotateX(Math.PI / 2), steel);
    wheel.position.set(x, 0.04, z);
    cab.add(wheel);
  }
  cab.position.set(3.8, 0, zWall - 0.35);
  room.add(cab);

  // stack of tyres in the corner and an oil drum
  const rubber = std({ color: "#1b1b1c", roughness: 0.9 });
  for (let i = 0; i < 4; i++)
    add(
      new THREE.TorusGeometry(0.24, 0.09, 12, 32).rotateX(Math.PI / 2),
      rubber,
      -HALF_X + 0.6,
      0.09 + i * 0.18,
      HALF_Z - 0.6,
    );
  add(
    new THREE.CylinderGeometry(0.29, 0.29, 0.88, 28),
    std({ color: "#2b4f7a", roughness: 0.5, metalness: 0.3 }),
    -HALF_X + 1.5,
    0.44,
    HALF_Z - 0.5,
  );

  room.traverse((o) => {
    o.userData.noContactShadow = true;
    o.userData.noPick = true;
  });
  return room;
}
