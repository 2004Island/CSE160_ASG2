// shaders.js - Vertex and Fragment shader source code

const VSHADER_SOURCE = `
    attribute vec4 a_Position;
    attribute vec3 a_Normal;
    uniform mat4 u_MvpMatrix;
    uniform mat4 u_ModelMatrix;
    uniform mat4 u_NormalMatrix;
    varying vec3 v_Normal;
    varying vec3 v_Position;
    void main() {
        gl_Position = u_MvpMatrix * a_Position;
        v_Position = vec3(u_ModelMatrix * a_Position);
        v_Normal = normalize(vec3(u_NormalMatrix * vec4(a_Normal, 0.0)));
    }
`;

const FSHADER_SOURCE = `
    precision mediump float;
    uniform vec3 u_Color;
    uniform vec3 u_LightPosition;
    uniform vec3 u_AmbientLight;
    varying vec3 v_Normal;
    varying vec3 v_Position;
    void main() {
        vec3 normal = normalize(v_Normal);
        vec3 lightDirection = normalize(u_LightPosition - v_Position);
        float nDotL = max(dot(lightDirection, normal), 0.0);
        vec3 diffuse = u_Color * nDotL;
        vec3 ambient = u_AmbientLight * u_Color;
        gl_FragColor = vec4(diffuse + ambient, 1.0);
    }
`;
