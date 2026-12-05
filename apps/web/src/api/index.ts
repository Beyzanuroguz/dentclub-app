import { demoApi } from './demo';
import { httpApi } from './http';

export const IS_DEMO = import.meta.env.VITE_DEMO === '1';
export const api = IS_DEMO ? demoApi : httpApi;
export * from './types';
