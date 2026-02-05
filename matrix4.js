// Matrix4.js - 4x4 Matrix operations for WebGL
class Matrix4 {
    constructor() {
        this.elements = new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ]);
    }

    setIdentity() {
        const e = this.elements;
        e[0] = 1; e[4] = 0; e[8] = 0; e[12] = 0;
        e[1] = 0; e[5] = 1; e[9] = 0; e[13] = 0;
        e[2] = 0; e[6] = 0; e[10] = 1; e[14] = 0;
        e[3] = 0; e[7] = 0; e[11] = 0; e[15] = 1;
        return this;
    }

    translate(x, y, z) {
        const e = this.elements;
        e[12] += e[0] * x + e[4] * y + e[8] * z;
        e[13] += e[1] * x + e[5] * y + e[9] * z;
        e[14] += e[2] * x + e[6] * y + e[10] * z;
        e[15] += e[3] * x + e[7] * y + e[11] * z;
        return this;
    }

    rotate(angle, x, y, z) {
        const rad = Math.PI * angle / 180;
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        const len = Math.sqrt(x * x + y * y + z * z);
        
        if (len === 0) return this;
        
        x /= len; y /= len; z /= len;
        
        const nc = 1 - c;
        const xy = x * y; const yz = y * z; const zx = z * x;
        const xs = x * s; const ys = y * s; const zs = z * s;
        
        const r00 = x * x * nc + c;
        const r01 = xy * nc + zs;
        const r02 = zx * nc - ys;
        const r10 = xy * nc - zs;
        const r11 = y * y * nc + c;
        const r12 = yz * nc + xs;
        const r20 = zx * nc + ys;
        const r21 = yz * nc - xs;
        const r22 = z * z * nc + c;
        
        const e = this.elements;
        const e0 = e[0], e1 = e[1], e2 = e[2], e3 = e[3];
        const e4 = e[4], e5 = e[5], e6 = e[6], e7 = e[7];
        const e8 = e[8], e9 = e[9], e10 = e[10], e11 = e[11];
        
        e[0] = e0 * r00 + e4 * r01 + e8 * r02;
        e[1] = e1 * r00 + e5 * r01 + e9 * r02;
        e[2] = e2 * r00 + e6 * r01 + e10 * r02;
        e[3] = e3 * r00 + e7 * r01 + e11 * r02;
        
        e[4] = e0 * r10 + e4 * r11 + e8 * r12;
        e[5] = e1 * r10 + e5 * r11 + e9 * r12;
        e[6] = e2 * r10 + e6 * r11 + e10 * r12;
        e[7] = e3 * r10 + e7 * r11 + e11 * r12;
        
        e[8] = e0 * r20 + e4 * r21 + e8 * r22;
        e[9] = e1 * r20 + e5 * r21 + e9 * r22;
        e[10] = e2 * r20 + e6 * r21 + e10 * r22;
        e[11] = e3 * r20 + e7 * r21 + e11 * r22;
        
        return this;
    }

    scale(x, y, z) {
        const e = this.elements;
        e[0] *= x; e[4] *= y; e[8] *= z;
        e[1] *= x; e[5] *= y; e[9] *= z;
        e[2] *= x; e[6] *= y; e[10] *= z;
        e[3] *= x; e[7] *= y; e[11] *= z;
        return this;
    }

    multiply(other) {
        const a = this.elements;
        const b = other.elements;
        const c = new Float32Array(16);
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                c[i * 4 + j] = 
                    a[i * 4 + 0] * b[0 + j] +
                    a[i * 4 + 1] * b[4 + j] +
                    a[i * 4 + 2] * b[8 + j] +
                    a[i * 4 + 3] * b[12 + j];
            }
        }
        
        this.elements = c;
        return this;
    }

    copy() {
        const m = new Matrix4();
        for (let i = 0; i < 16; i++) {
            m.elements[i] = this.elements[i];
        }
        return m;
    }

    setPerspective(fovy, aspect, near, far) {
        const f = 1.0 / Math.tan(fovy * Math.PI / 360.0);
        const nf = 1.0 / (near - far);
        const e = this.elements;
        
        e[0] = f / aspect; e[4] = 0; e[8] = 0; e[12] = 0;
        e[1] = 0; e[5] = f; e[9] = 0; e[13] = 0;
        e[2] = 0; e[6] = 0; e[10] = (far + near) * nf; e[14] = 2 * far * near * nf;
        e[3] = 0; e[7] = 0; e[11] = -1; e[15] = 0;
        
        return this;
    }
}
