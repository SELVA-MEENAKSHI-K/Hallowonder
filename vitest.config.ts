import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // world.test.ts belongs to the unfinished pilot kit (its modules are not restored yet); re-enable it when T0 resumes.
  test: { environment: 'node', include: ['src/**/*.test.ts'], exclude: [...configDefaults.exclude, 'src/three/world/world.test.ts'] },
});
