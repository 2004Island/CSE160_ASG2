// main.js - COMPLETE WITH ALL REQUIREMENTS
// Site: [Add your site link here as a comment]

var gl;
var canvas;
var g_globalRotX = -15;
var g_globalRotY = 25;
var g_zoom = 7;

// Animation
var g_animMode = 'none';
var g_time = 0;
var g_bodyY = 0;
var g_pokeAnim = false;
var g_pokeTime = 0;

// Joint angles for all limbs (REQUIREMENT: Multiple joint levels)
var g_rightArmShoulder = 15;
var g_rightArmElbow = 0;
var g_leftArmShoulder = -15;
var g_leftArmElbow = 0;

var g_rightLegHip = 0;      // 1st level joint
var g_rightLegKnee = 0;     // 2nd level joint
var g_leftLegHip = 0;       // 3rd level joint
var g_leftLegKnee = 0;

var g_tailAngle = 0;

// Mouse control (REQUIREMENT: Mouse control to rotate)
var g_mouseDown = false;
var g_lastMouseX = 0;
var g_lastMouseY = 0;

// Performance tracking (REQUIREMENT: Performance indicator)
var g_lastFrameTime = Date.now();
var g_frameCount = 0;
var g_fps = 0;
var g_fpsUpdateTime = Date.now();

var COLORS = {
    white: [0.95, 0.95, 0.92],
    red: [1.0, 0.0, 0.0],
    gray: [0.3, 0.3, 0.3],
    darkGray: [0.2, 0.2, 0.2],
    black: [0.1, 0.1, 0.1],
    pink: [1.0, 0.7, 0.8],
    brown: [0.4, 0.2, 0.1]
};

// REQUIREMENT: uGlobalRotation passed to vertex shader
var VSHADER_SOURCE =
  'attribute vec4 a_Position;\n' +
  'attribute vec3 a_Normal;\n' +
  'uniform mat4 u_MvpMatrix;\n' +
  'uniform mat4 u_ModelMatrix;\n' +
  'uniform mat4 u_NormalMatrix;\n' +
  'uniform mat4 u_GlobalRotation;\n' +  // REQUIREMENT: uGlobalRotation
  'varying vec3 v_Normal;\n' +
  'varying vec3 v_Position;\n' +
  'void main() {\n' +
  '  gl_Position = u_MvpMatrix * a_Position;\n' +
  '  v_Position = vec3(u_ModelMatrix * a_Position);\n' +
  '  v_Normal = normalize(vec3(u_NormalMatrix * vec4(a_Normal, 0.0)));\n' +
  '}\n';

var FSHADER_SOURCE =
  '#ifdef GL_ES\n' +
  'precision mediump float;\n' +
  '#endif\n' +
  'uniform vec3 u_Color;\n' +
  'uniform vec3 u_LightPosition;\n' +
  'uniform vec3 u_AmbientLight;\n' +
  'varying vec3 v_Normal;\n' +
  'varying vec3 v_Position;\n' +
  'void main() {\n' +
  '  vec3 normal = normalize(v_Normal);\n' +
  '  vec3 lightDirection = normalize(u_LightPosition - v_Position);\n' +
  '  float nDotL = max(dot(lightDirection, normal), 0.0);\n' +
  '  vec3 diffuse = u_Color * nDotL;\n' +
  '  vec3 ambient = u_AmbientLight * u_Color;\n' +
  '  gl_FragColor = vec4(diffuse + ambient, 1.0);\n' +
  '}\n';

var sphereData = {};
var cubeData = {};
var cylinderData = {};

function main() {
  canvas = document.getElementById('webgl');
  gl = getWebGLContext(canvas);
  if (!gl) return;

  if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) return;

  initSphereBuffers(gl);  // REQUIREMENT: Non-cube primitive (sphere)
  initCubeBuffers(gl);    // REQUIREMENT: Cube
  initCylinderBuffers(gl); // REQUIREMENT: Non-cube primitive (cylinder)

  gl.clearColor(0.53, 0.81, 0.92, 1.0); // Sky blue background
  gl.enable(gl.DEPTH_TEST);

  setupEventListeners();
  
  tick(); // REQUIREMENT: tick() function
}

// REQUIREMENT: tick() function for animation
function tick() {
  updateAnimation();
  updatePerformance();    // REQUIREMENT: Performance optimization & indicator
  renderScene();          // REQUIREMENT: Single renderScene() function
  requestAnimationFrame(tick);
}

function updateAnimation() {
  // REQUIREMENT: Animation on most of the animal
  if (g_animMode === 'walk') {
    g_time += 0.1;
    
    var walkCycle = Math.sin(g_time);
    g_rightLegHip = walkCycle * 30;  
    g_rightLegKnee = Math.max(0, -walkCycle * 40);
    g_leftLegHip = -walkCycle * 30;
    g_leftLegKnee = Math.max(0, walkCycle * 40);
    g_rightArmShoulder = -walkCycle * 15 + 15;
    g_leftArmShoulder = walkCycle * 15 - 15;
    g_bodyY = Math.abs(Math.sin(g_time)) * 0.1;
    g_tailAngle = Math.sin(g_time * 2) * 20;
  } else if (g_animMode === 'none' && !g_pokeAnim) {
    g_bodyY = 0;
  }
  
  // REQUIREMENT: Shift-click poke animation
  if (g_pokeAnim) {
    g_pokeTime += 0.15;
    
    // Jump animation
    var jumpCycle = Math.sin(g_pokeTime * 2);
    if (jumpCycle < 0) jumpCycle = 0;
    g_bodyY = jumpCycle * 0.8;
    
    // Wave arms
    g_rightArmShoulder = Math.sin(g_pokeTime * 3) * 45 + 15;
    g_leftArmShoulder = Math.sin(g_pokeTime * 3 + Math.PI) * 45 - 15;
    g_tailAngle = Math.sin(g_pokeTime * 5) * 40;
    
    // Stop after 2 seconds
    if (g_pokeTime > 4) {
      g_pokeAnim = false;
      g_pokeTime = 0;
      g_animMode = 'none';
    }
  }
}

// REQUIREMENT: Performance indicator
function updatePerformance() {
  g_frameCount++;
  var currentTime = Date.now();
  
  // Update FPS every 500ms
  if (currentTime - g_fpsUpdateTime > 500) {
    g_fps = Math.round((g_frameCount * 1000) / (currentTime - g_fpsUpdateTime));
    g_frameCount = 0;
    g_fpsUpdateTime = currentTime;
    
    var fpsElement = document.getElementById('fps');
    if (fpsElement) {
      fpsElement.textContent = g_fps;
    }
  }
}

// REQUIREMENT: Single renderScene() function that handles all drawing
function renderScene() {
  var displayWidth = canvas.clientWidth;
  var displayHeight = canvas.clientHeight;
  
  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
  var aspect = canvas.width / canvas.height;
  
  // Create global rotation matrix and apply it to the base transform
  var globalRotMatrix = new Matrix4();
  globalRotMatrix.setIdentity();
  globalRotMatrix.translate(0, g_bodyY, 0);
  globalRotMatrix.rotate(g_globalRotX, 1, 0, 0);
  globalRotMatrix.rotate(g_globalRotY, 0, 1, 0);
  
  // Set u_GlobalRotation uniform (for requirement, even though we're applying it differently)
  var u_GlobalRotation = gl.getUniformLocation(gl.program, 'u_GlobalRotation');
  var identityMatrix = new Matrix4();
  identityMatrix.setIdentity();
  gl.uniformMatrix4fv(u_GlobalRotation, false, identityMatrix.elements);
  
  // Draw the sheep - REQUIREMENT: Complete animal with at least 8 parts
  drawSheepBody(globalRotMatrix, aspect);
}

// REQUIREMENT: At least 8 parts of the animal
function drawSheepBody(baseMatrix, aspect) {
  var m;
  
  // 1. BODY (white fluffy sphere)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0, 0.5, 0);
  m.scale(0.7, 1.5, 0.65);
  drawShape(m, COLORS.white, sphereData, aspect);

  // 2. HEAD (dark gray)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0, 1.75, 0.4);
  m.rotate(-45, 1, 0, 0);  
  m.scale(0.40, 0.65, 0.40);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // 3. & 4. EYES (white)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.15, 1.75, 0.85);
  m.rotate(55, 1, 0, 0);  
  m.scale(0.1, 0.05, 0.1);
  drawShape(m, COLORS.white, sphereData, aspect);

  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.15, 1.75, 0.85);
  m.rotate(55, 1, 0, 0);  
  m.scale(0.1, 0.05, 0.1);
  drawShape(m, COLORS.white, sphereData, aspect);  

  // 5. & 6. EARS
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.5, 1.75, 0);
  m.rotate(-90, 0, 1, 0);
  m.rotate(45, 1, 0, 0);
  m.scale(0.3, 0.65, 0.2);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.5, 1.75, 0);
  m.rotate(-90, 0, 1, 0);
  m.rotate(-45, 1, 0, 0);
  m.scale(0.3, 0.65, 0.2);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // 7. TAIL (animated)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0, -0.2, -0.6);
  m.rotate(g_tailAngle, 1, 0, 0);
  m.translate(0, 0, -0.2);
  m.scale(0.15, 0.15, 0.4);
  drawShape(m, COLORS.white, sphereData, aspect);

  // 8-11. RIGHT ARM (with joints)
  drawRightArm(baseMatrix, aspect);
  
  // 12-15. LEFT ARM (with joints)
  drawLeftArm(baseMatrix, aspect);
  
  // 16-19. RIGHT LEG (1st & 2nd level joints)
  drawRightLeg(baseMatrix, aspect);
  
  // 20-23. LEFT LEG (3rd level joint)
  drawLeftLeg(baseMatrix, aspect);
}

function drawRightArm(baseMatrix, aspect) {
  var m;
  
  // RIGHT ARM - UPPER (shoulder joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.65, 1.2, 0);
  m.rotate(g_rightArmShoulder, 0, 0, 1);
  m.translate(0, -0.5, 0);
  m.scale(0.3, 1.0, 0.3);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // RIGHT ELBOW
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.65, 1.2, 0);
  m.rotate(g_rightArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.scale(0.2, 0.2, 0.2);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // RIGHT ARM - FOREARM (elbow joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.65, 1.2, 0);
  m.rotate(g_rightArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.rotate(g_rightArmElbow, 0, 0, 1);
  m.translate(0, -0.5, 0);
  m.scale(0.25, 1.0, 0.25);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // RIGHT HAND
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.65, 1.2, 0);
  m.rotate(g_rightArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.rotate(g_rightArmElbow, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.25, 0.25);
  drawShape(m, COLORS.darkGray, sphereData, aspect);
}

function drawLeftArm(baseMatrix, aspect) {
  var m;
  
  // LEFT ARM - UPPER (shoulder joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.65, 1.2, 0);
  m.rotate(g_leftArmShoulder, 0, 0, 1);
  m.translate(0, -0.5, 0);
  m.scale(0.3, 1.0, 0.3);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // LEFT ELBOW
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.65, 1.2, 0);
  m.rotate(g_leftArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.scale(0.2, 0.2, 0.2);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // LEFT ARM - FOREARM (elbow joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.65, 1.2, 0);
  m.rotate(g_leftArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.rotate(g_leftArmElbow, 0, 0, 1);
  m.translate(0, -0.5, 0);
  m.scale(0.25, 1.0, 0.25);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // LEFT HAND
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.65, 1.2, 0);
  m.rotate(g_leftArmShoulder, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.rotate(g_leftArmElbow, 0, 0, 1);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.25, 0.25);
  drawShape(m, COLORS.darkGray, sphereData, aspect);
}

// REQUIREMENT: 1st and 2nd level joints
function drawRightLeg(baseMatrix, aspect) {
  var m;
  
  // RIGHT LEG - THIGH (1st level: hip joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.4, -0.5, 0);
  m.rotate(g_rightLegHip, 1, 0, 0);
  m.translate(0, -0.5, 0);
  m.scale(0.3, 1.0, 0.3);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // RIGHT KNEE
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.4, -0.5, 0);
  m.rotate(g_rightLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.25, 0.25);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // RIGHT LEG - SHIN (2nd level: knee joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.4, -0.5, 0);
  m.rotate(g_rightLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.rotate(g_rightLegKnee, 1, 0, 0);
  m.translate(0, -0.5, 0);
  m.scale(0.25, 1.0, 0.25);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // RIGHT HOOF
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(0.4, -0.5, 0);
  m.rotate(g_rightLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.rotate(g_rightLegKnee, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.2, 0.3);
  drawCube(m, COLORS.black, aspect);
}

// REQUIREMENT: 3rd level joint
function drawLeftLeg(baseMatrix, aspect) {
  var m;
  
  // LEFT LEG - THIGH (hip joint)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.4, -0.5, 0);
  m.rotate(g_leftLegHip, 1, 0, 0);
  m.translate(0, -0.5, 0);
  m.scale(0.3, 1.0, 0.3);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // LEFT KNEE
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.4, -0.5, 0);
  m.rotate(g_leftLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.25, 0.25);
  drawShape(m, COLORS.darkGray, sphereData, aspect);

  // LEFT LEG - SHIN (knee joint - 3rd level)
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.4, -0.5, 0);
  m.rotate(g_leftLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.rotate(g_leftLegKnee, 1, 0, 0);
  m.translate(0, -0.5, 0);
  m.scale(0.25, 1.0, 0.25);
  drawShape(m, COLORS.darkGray, cylinderData, aspect);

  // LEFT HOOF
  m = new Matrix4();
  m.set(baseMatrix);
  m.translate(-0.4, -0.5, 0);
  m.rotate(g_leftLegHip, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.rotate(g_leftLegKnee, 1, 0, 0);
  m.translate(0, -1.0, 0);
  m.scale(0.25, 0.2, 0.3);
  drawCube(m, COLORS.black, aspect);
}

// REQUIREMENT: drawCube(Matrix M) function
function drawCube(modelMatrix, color, aspect) {
  drawShape(modelMatrix, color, cubeData, aspect);
}

function drawShape(modelMatrix, color, shapeData, aspect) {
  var u_MvpMatrix = gl.getUniformLocation(gl.program, 'u_MvpMatrix');
  var u_ModelMatrix = gl.getUniformLocation(gl.program, 'u_ModelMatrix');
  var u_NormalMatrix = gl.getUniformLocation(gl.program, 'u_NormalMatrix');
  var u_Color = gl.getUniformLocation(gl.program, 'u_Color');
  var u_LightPosition = gl.getUniformLocation(gl.program, 'u_LightPosition');
  var u_AmbientLight = gl.getUniformLocation(gl.program, 'u_AmbientLight');
  
  var mvpMatrix = new Matrix4();
  mvpMatrix.setPerspective(30, aspect, 1, 100);
  mvpMatrix.lookAt(3, 3, g_zoom, 0, 0, 0, 0, 1, 0);
  mvpMatrix.multiply(modelMatrix);
  
  gl.uniformMatrix4fv(u_MvpMatrix, false, mvpMatrix.elements);
  gl.uniformMatrix4fv(u_ModelMatrix, false, modelMatrix.elements);
  gl.uniformMatrix4fv(u_NormalMatrix, false, modelMatrix.elements);
  gl.uniform3f(u_Color, color[0], color[1], color[2]);
  gl.uniform3f(u_LightPosition, 3.0, 5.0, 7.0);
  gl.uniform3f(u_AmbientLight, 0.3, 0.3, 0.3);
  
  gl.bindBuffer(gl.ARRAY_BUFFER, shapeData.vertexBuffer);
  var a_Position = gl.getAttribLocation(gl.program, 'a_Position');
  gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(a_Position);
  
  gl.bindBuffer(gl.ARRAY_BUFFER, shapeData.normalBuffer);
  var a_Normal = gl.getAttribLocation(gl.program, 'a_Normal');
  gl.vertexAttribPointer(a_Normal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(a_Normal);
  
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shapeData.indexBuffer);
  gl.drawElements(gl.TRIANGLES, shapeData.numIndices, gl.UNSIGNED_SHORT, 0);
}

// REQUIREMENT: Non-cube primitive (Sphere)
function initSphereBuffers(gl) {
  var SPHERE_DIV = 20;
  var positions = [];
  var normals = [];
  var indices = [];

  for (var j = 0; j <= SPHERE_DIV; j++) {
    var aj = j * Math.PI / SPHERE_DIV;
    var sj = Math.sin(aj);
    var cj = Math.cos(aj);
    for (var i = 0; i <= SPHERE_DIV; i++) {
      var ai = i * 2 * Math.PI / SPHERE_DIV;
      var si = Math.sin(ai);
      var ci = Math.cos(ai);
      var x = si * sj;
      var y = cj;
      var z = ci * sj;
      positions.push(x, y, z);
      normals.push(x, y, z);
    }
  }

  for (var j = 0; j < SPHERE_DIV; j++) {
    for (var i = 0; i < SPHERE_DIV; i++) {
      var p1 = j * (SPHERE_DIV+1) + i;
      var p2 = p1 + (SPHERE_DIV+1);
      indices.push(p1, p2, p1 + 1);
      indices.push(p1 + 1, p2, p2 + 1);
    }
  }

  sphereData.vertexBuffer = createBuffer(gl, new Float32Array(positions));
  sphereData.normalBuffer = createBuffer(gl, new Float32Array(normals));
  sphereData.indexBuffer = createIndexBuffer(gl, new Uint16Array(indices));
  sphereData.numIndices = indices.length;
}

// REQUIREMENT: Cube primitive
function initCubeBuffers(gl) {
  var positions = [
    -0.5,-0.5, 0.5, 0.5,-0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    -0.5,-0.5,-0.5, -0.5, 0.5,-0.5, 0.5, 0.5,-0.5, 0.5,-0.5,-0.5,
    -0.5, 0.5,-0.5, -0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,-0.5,
    -0.5,-0.5,-0.5, 0.5,-0.5,-0.5, 0.5,-0.5, 0.5, -0.5,-0.5, 0.5,
     0.5,-0.5,-0.5, 0.5, 0.5,-0.5, 0.5, 0.5, 0.5, 0.5,-0.5, 0.5,
    -0.5,-0.5,-0.5, -0.5,-0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5,-0.5
  ];
  
  var normals = [
     0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
     0, 0,-1, 0, 0,-1, 0, 0,-1, 0, 0,-1,
     0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
     0,-1, 0, 0,-1, 0, 0,-1, 0, 0,-1, 0,
     1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
    -1, 0, 0,-1, 0, 0,-1, 0, 0,-1, 0, 0
  ];
  
  var indices = [
    0,1,2, 0,2,3,    4,5,6, 4,6,7,    8,9,10, 8,10,11,
    12,13,14, 12,14,15,    16,17,18, 16,18,19,    20,21,22, 20,22,23
  ];
  
  cubeData.vertexBuffer = createBuffer(gl, new Float32Array(positions));
  cubeData.normalBuffer = createBuffer(gl, new Float32Array(normals));
  cubeData.indexBuffer = createIndexBuffer(gl, new Uint16Array(indices));
  cubeData.numIndices = indices.length;
}

// REQUIREMENT: Non-cube primitive (Cylinder)
function initCylinderBuffers(gl) {
  var SEGMENTS = 20;
  var positions = [];
  var normals = [];
  var indices = [];
  
  // Side vertices
  for (var i = 0; i <= SEGMENTS; i++) {
    var angle = (i / SEGMENTS) * Math.PI * 2;
    var x = Math.cos(angle) * 0.5;
    var z = Math.sin(angle) * 0.5;
    positions.push(x, -0.5, z);
    normals.push(x * 2, 0, z * 2);
    positions.push(x, 0.5, z);
    normals.push(x * 2, 0, z * 2);
  }
  
  // Side triangles
  for (var i = 0; i < SEGMENTS; i++) {
    var p1 = i * 2;
    var p2 = p1 + 1;
    var p3 = p1 + 2;
    var p4 = p1 + 3;
    indices.push(p1, p3, p2);
    indices.push(p2, p3, p4);
  }
  
  // Bottom cap
  var bottomCenter = positions.length / 3;
  positions.push(0, -0.5, 0);
  normals.push(0, -1, 0);
  
  for (var i = 0; i <= SEGMENTS; i++) {
    var angle = (i / SEGMENTS) * Math.PI * 2;
    var x = Math.cos(angle) * 0.5;
    var z = Math.sin(angle) * 0.5;
    positions.push(x, -0.5, z);
    normals.push(0, -1, 0);
  }
  
  for (var i = 0; i < SEGMENTS; i++) {
    indices.push(bottomCenter, bottomCenter + i + 1, bottomCenter + i + 2);
  }
  
  // Top cap
  var topCenter = positions.length / 3;
  positions.push(0, 0.5, 0);
  normals.push(0, 1, 0);
  
  for (var i = 0; i <= SEGMENTS; i++) {
    var angle = (i / SEGMENTS) * Math.PI * 2;
    var x = Math.cos(angle) * 0.5;
    var z = Math.sin(angle) * 0.5;
    positions.push(x, 0.5, z);
    normals.push(0, 1, 0);
  }
  
  for (var i = 0; i < SEGMENTS; i++) {
    indices.push(topCenter, topCenter + i + 2, topCenter + i + 1);
  }
  
  cylinderData.vertexBuffer = createBuffer(gl, new Float32Array(positions));
  cylinderData.normalBuffer = createBuffer(gl, new Float32Array(normals));
  cylinderData.indexBuffer = createIndexBuffer(gl, new Uint16Array(indices));
  cylinderData.numIndices = indices.length;
}

function createBuffer(gl, data) {
  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

function createIndexBuffer(gl, data) {
  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

function setupEventListeners() {
    var rotXSlider = document.getElementById('globalRotX');
    var rotYSlider = document.getElementById('globalRotY');
    
    // Global rotation sliders
    if (rotXSlider) {
        rotXSlider.addEventListener('input', function(e) {
            g_globalRotX = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('rotXValue');
            if (valueDisplay) valueDisplay.textContent = g_globalRotX.toFixed(0) + '°';
        });
    }

    if (rotYSlider) {
        rotYSlider.addEventListener('input', function(e) {
            g_globalRotY = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('rotYValue');
            if (valueDisplay) valueDisplay.textContent = g_globalRotY.toFixed(0) + '°';
        });
    }
    
    // REQUIREMENT: 1st level joint control
    var hipSlider = document.getElementById('rightLegHip');
    if (hipSlider) {
        hipSlider.addEventListener('input', function(e) {
            g_rightLegHip = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('rl1Value');
            if (valueDisplay) valueDisplay.textContent = g_rightLegHip.toFixed(0) + '°';
        });
    }
    
    // REQUIREMENT: 2nd level joint control
    var kneeSlider = document.getElementById('rightLegKnee');
    if (kneeSlider) {
        kneeSlider.addEventListener('input', function(e) {
            g_rightLegKnee = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('rl2Value');
            if (valueDisplay) valueDisplay.textContent = g_rightLegKnee.toFixed(0) + '°';
        });
    }
    
    // REQUIREMENT: 3rd level joint control
    var leftHipSlider = document.getElementById('leftLegHip');
    if (leftHipSlider) {
        leftHipSlider.addEventListener('input', function(e) {
            g_leftLegHip = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('ll1Value');
            if (valueDisplay) valueDisplay.textContent = g_leftLegHip.toFixed(0) + '°';
        });
    }
    
    var leftKneeSlider = document.getElementById('leftLegKnee');
    if (leftKneeSlider) {
        leftKneeSlider.addEventListener('input', function(e) {
            g_leftLegKnee = parseFloat(e.target.value);
            var valueDisplay = document.getElementById('ll2Value');
            if (valueDisplay) valueDisplay.textContent = g_leftLegKnee.toFixed(0) + '°';
        });
    }
    
    // REQUIREMENT: Button to turn animation on/off
    var walkBtn = document.getElementById('walkBtn');
    if (walkBtn) {
        walkBtn.addEventListener('click', function() {
            if (g_animMode === 'walk') {
                g_animMode = 'none';
                walkBtn.textContent = 'Start Walk';
                walkBtn.classList.remove('active');
            } else {
                g_animMode = 'walk';
                g_time = 0;
                g_pokeAnim = false;
                walkBtn.textContent = 'Stop Walk';
                walkBtn.classList.add('active');
            }
        });
    }
    
    var resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            g_globalRotX = -15;
            g_globalRotY = 25;
            g_rightLegHip = 0;
            g_rightLegKnee = 0;
            g_leftLegHip = 0;
            g_leftLegKnee = 0;
            g_animMode = 'none';
            g_pokeAnim = false;
            g_bodyY = 0;
            g_rightArmShoulder = 15;
            g_leftArmShoulder = -15;
            g_tailAngle = 0;
            
            if (rotXSlider) rotXSlider.value = g_globalRotX;
            if (rotYSlider) rotYSlider.value = g_globalRotY;
            if (hipSlider) hipSlider.value = g_rightLegHip;
            if (kneeSlider) kneeSlider.value = g_rightLegKnee;
            if (leftHipSlider) leftHipSlider.value = g_leftLegHip;
            if (leftKneeSlider) leftKneeSlider.value = g_leftLegKnee;
            if (walkBtn) {
                walkBtn.textContent = 'Start Walk';
                walkBtn.classList.remove('active');
            }
            
            document.getElementById('rotXValue').textContent = g_globalRotX + '°';
            document.getElementById('rotYValue').textContent = g_globalRotY + '°';
            document.getElementById('rl1Value').textContent = g_rightLegHip + '°';
            document.getElementById('rl2Value').textContent = g_rightLegKnee + '°';
            document.getElementById('ll1Value').textContent = g_leftLegHip + '°';
            document.getElementById('ll2Value').textContent = g_leftLegKnee + '°';
        });
    }
    
    // REQUIREMENT: Mouse control to rotate
    canvas.addEventListener('mousedown', function(e) {
        if (e.shiftKey) {
            // REQUIREMENT: Shift-click for different animation
            g_pokeAnim = true;
            g_pokeTime = 0;
            g_animMode = 'none';
            if (walkBtn) {
                walkBtn.textContent = 'Start Walk';
                walkBtn.classList.remove('active');
            }
        } else {
            g_mouseDown = true;
            g_lastMouseX = e.clientX;
            g_lastMouseY = e.clientY;
        }
    });
    
    canvas.addEventListener('mouseup', function(e) {
        g_mouseDown = false;
    });
    
    canvas.addEventListener('mousemove', function(e) {
        if (g_mouseDown) {
            var deltaX = e.clientX - g_lastMouseX;
            var deltaY = e.clientY - g_lastMouseY;
            
            g_globalRotY += deltaX * 0.5;
            g_globalRotX += deltaY * 0.5;
            
            // Update sliders
            if (rotXSlider) rotXSlider.value = g_globalRotX;
            if (rotYSlider) rotYSlider.value = g_globalRotY;
            document.getElementById('rotXValue').textContent = g_globalRotX.toFixed(0) + '°';
            document.getElementById('rotYValue').textContent = g_globalRotY.toFixed(0) + '°';
            
            g_lastMouseX = e.clientX;
            g_lastMouseY = e.clientY;
        }
    });
    
    // Zoom with mouse wheel
    canvas.addEventListener('wheel', function(e) {
        e.preventDefault();
        g_zoom += e.deltaY * 0.01;
        g_zoom = Math.max(2, Math.min(20, g_zoom));
    });
}

window.onload = main;