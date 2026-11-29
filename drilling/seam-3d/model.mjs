export const EXTENT = { x: 110, z: 41 };
export const OFFSET = 2;
export const HALF_BAND = 0.25;
export const roof = (x,z) => .037*x - .024*z + .55*Math.sin(x/13 + z/16) + .2*Math.sin(z/4 - x/9) + .12*Math.cos(x/3.3 + z/6);
export const thickness = (x,z) => 4.7 + .58*Math.sin(x/17 - z/13) + .37*Math.cos(z/6 + x/10);
export const floor = (x,z) => roof(x,z) - thickness(x,z);
export const target = (x,z) => roof(x,z) - OFFSET;
export const targetTop = (x,z) => target(x,z) + HALF_BAND;
export const targetBottom = (x,z) => target(x,z) - HALF_BAND;
