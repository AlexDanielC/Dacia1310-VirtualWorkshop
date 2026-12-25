import * as THREE from "three";
import { HorizontalBlurShader } from "three/examples/jsm/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/examples/jsm/shaders/VerticalBlurShader.js";

/**
 * Soft contact shadow under the car: an orthographic depth render from below
 * the ground, blurred twice and shown on a ground-aligned plane. Rendered
 * only when the car changes (panels open, parts hidden), not every frame.
 */
export class ContactShadow {
  readonly group = new THREE.Group();
  private rt: THREE.WebGLRenderTarget;
  private rtBlur: THREE.WebGLRenderTarget;
  private cam: THREE.OrthographicCamera;
  private plane: THREE.Mesh;
  private blurPlane: THREE.Mesh;
  private depthMat: THREE.MeshDepthMaterial;
  private hBlur: THREE.ShaderMaterial;
  private vBlur: THREE.ShaderMaterial;

  constructor(
    width = 6.2,
    depth = 3.6,
    private readonly height = 1.6,
    res = 1024,
    opacity = 0.85,
  ) {
    this.rt = new THREE.WebGLRenderTarget(res, res);
    this.rt.texture.generateMipmaps = false;
    this.rtBlur = new THREE.WebGLRenderTarget(res, res);
    this.rtBlur.texture.generateMipmaps = false;

    const geo = new THREE.PlaneGeometry(width, depth).rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: this.rt.texture,
      opacity,
      transparent: true,
      depthWrite: false,
    });
    this.plane = new THREE.Mesh(geo, mat);
    this.plane.renderOrder = 1;
    this.plane.scale.y = -1;
    this.group.add(this.plane);

    this.blurPlane = new THREE.Mesh(geo);
    this.blurPlane.visible = false;
    this.group.add(this.blurPlane);

    this.cam = new THREE.OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2, 0, height);
    this.cam.rotation.x = Math.PI / 2;
    this.group.add(this.cam);

    this.depthMat = new THREE.MeshDepthMaterial();
    this.depthMat.userData.darkness = { value: 1.25 };
    this.depthMat.onBeforeCompile = (shader) => {
      shader.uniforms.darkness = this.depthMat.userData.darkness;
      shader.fragmentShader = /* glsl */ `
        uniform float darkness;
        ${shader.fragmentShader.replace(
          "gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );",
          "gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );",
        )}
      `;
    };
    this.depthMat.depthTest = false;
    this.depthMat.depthWrite = false;

    this.hBlur = new THREE.ShaderMaterial(HorizontalBlurShader);
    this.hBlur.depthTest = false;
    this.vBlur = new THREE.ShaderMaterial(VerticalBlurShader);
    this.vBlur.depthTest = false;
    this.group.position.y = 0.001;
  }

  private blur(renderer: THREE.WebGLRenderer, amount: number) {
    this.blurPlane.visible = true;
    this.blurPlane.material = this.hBlur;
    (this.hBlur.uniforms.tDiffuse as THREE.IUniform).value = this.rt.texture;
    (this.hBlur.uniforms.h as THREE.IUniform).value = amount / 256;
    renderer.setRenderTarget(this.rtBlur);
    renderer.render(this.blurPlane, this.cam);

    this.blurPlane.material = this.vBlur;
    (this.vBlur.uniforms.tDiffuse as THREE.IUniform).value = this.rtBlur.texture;
    (this.vBlur.uniforms.v as THREE.IUniform).value = amount / 256;
    renderer.setRenderTarget(this.rt);
    renderer.render(this.blurPlane, this.cam);
    this.blurPlane.visible = false;
  }

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    const prevBg = scene.background;
    const prevEnvBg = scene.backgroundIntensity;
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (o.userData.noContactShadow && o.visible) {
        hidden.push(o);
        o.visible = false;
      }
    });
    scene.background = null;
    scene.overrideMaterial = this.depthMat;
    this.plane.visible = false;
    const prevClear = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(scene, this.cam);
    scene.overrideMaterial = null;
    this.blur(renderer, 1.2);
    this.blur(renderer, 0.5);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(prevClear);
    scene.background = prevBg;
    scene.backgroundIntensity = prevEnvBg;
    this.plane.visible = true;
    for (const o of hidden) o.visible = true;
    void this.height;
  }
}
