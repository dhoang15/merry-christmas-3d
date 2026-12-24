import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ==========================================
// CUSTOM GLSL MICRO-PIXEL POINT-CLOUD SHADER
// Fine crisp dots with Lambert diffuse + Blinn-Phong specular highlights
// ==========================================

export function createMicroPixelMaterial(uniforms) {
    return new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
            attribute vec3 aColor;
            attribute vec3 aNormal;
            attribute float aSize;
            attribute float aDelay;
            attribute float aSpec;
            attribute float aPhase;

            uniform float uTime;
            uniform float uBuildTime;
            uniform float uPixelRatio;

            varying vec3 vColor;
            varying vec3 vNormal;
            varying float vAlpha;
            varying float vSpec;

            void main() {
                float reveal = smoothstep(aDelay, aDelay + 0.55, uBuildTime);
                vec3 pos = position;
                pos.y += (1.0 - reveal) * 0.72;

                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_Position = projectionMatrix * mvPosition;

                float shimmer = 0.85 + 0.15 * sin(uTime * 3.1 + aPhase);
                float dist = max(2.0, -mvPosition.z);
                gl_PointSize = clamp(aSize * uPixelRatio * (225.0 / dist) * (0.25 + 0.75 * reveal), 1.1, 24.0);

                vColor = aColor;
                vNormal = length(aNormal) > 0.001 ? normalize(normalMatrix * aNormal) : vec3(0.0, 0.0, 1.0);
                vAlpha = reveal * shimmer;
                vSpec = aSpec;
            }
        `,
        fragmentShader: `
            uniform float uUseLighting;

            varying vec3 vColor;
            varying vec3 vNormal;
            varying float vAlpha;
            varying float vSpec;

            void main() {
                if (vAlpha <= 0.01) discard;
                vec2 c = gl_PointCoord - vec2(0.5);
                float d = length(c);
                if (d > 0.5) discard;

                float core = pow(max(0.0, 1.0 - d * 2.0), 1.35);

                vec3 N = normalize(vNormal);
                vec3 L1 = normalize(vec3(0.55, 0.85, 0.65));
                vec3 L2 = normalize(vec3(-0.7, 0.25, -0.5));
                vec3 V = vec3(0.0, 0.0, 1.0);
                vec3 H = normalize(L1 + V);

                float diff = max(dot(N, L1), 0.0) * 0.72 + max(dot(N, L2), 0.0) * 0.28;
                float shade = 0.62 + diff * 0.74;
                float spec = pow(max(dot(N, H), 0.0), 18.0) * vSpec * 1.25;

                vec3 litColor = vColor * shade + vec3(1.0, 0.98, 0.92) * spec;
                vec3 finalCol = mix(vColor * 1.15, litColor, uUseLighting);

                gl_FragColor = vec4(finalCol, core * vAlpha * 0.96);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
}
