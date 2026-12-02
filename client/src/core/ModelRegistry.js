// 로우폴리 기본 생성 + 추후 외부 .glb 모델 자동 교체 폴백 로더
(function (global) {
  class ModelRegistry {
    constructor(config) {
      this.config = config || { karts: {}, landmarks: {} };
      this.cache = new Map();
      this.gltfLoader = (typeof THREE !== 'undefined' && THREE.GLTFLoader)
        ? new THREE.GLTFLoader()
        : null;
    }

    /**
     * 외부 .glb 모델이 models.json에 등록되어 있으면 비동기로 교체하고,
     * 없거나 로드에 실패하면 즉시 fallbackBuilder()가 반환한 로우폴리 그룹을 사용합니다.
     */
    createWithFallback(category, key, fallbackBuilder, paintHex) {
      const container = new THREE.Group();
      const fallbackMesh = fallbackBuilder(paintHex);
      container.add(fallbackMesh);

      const entry = this.config[category] && this.config[category][key];
      if (!entry || !entry.url || !this.gltfLoader) {
        return container;
      }

      this.gltfLoader.load(
        entry.url,
        (gltf) => {
          const model = gltf.scene;
          const s = entry.scale || 1.0;
          model.scale.set(s, s, s);
          if (entry.rotationY) model.rotation.y = entry.rotationY;

          if (paintHex && entry.paintMesh) {
            model.traverse((child) => {
              if (child.isMesh && child.name.includes(entry.paintMesh) && child.material) {
                child.material = child.material.clone();
                child.material.color.set(paintHex);
              }
            });
          }

          container.remove(fallbackMesh);
          container.add(model);
        },
        undefined,
        () => {
          // .glb 파일이 아직 없는 경우 기본 로우폴리 메쉬 유지
        }
      );

      return container;
    }
  }

  global.ModelRegistry = ModelRegistry;
})(window);
