import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/loaders/GLTFLoader.js')) return 'gltf'
          if (id.includes('/node_modules/three/')) return 'three'
        }
      }
    }
  }
})
