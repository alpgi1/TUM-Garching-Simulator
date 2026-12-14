// index.mjs: every hand-made model, in the order they are packed. tools/bake/models.mjs turns them into one file.
import mw from './mw.mjs';
import { shellA, shellB, shellC } from './u6.mjs';
import forecourt from './forecourt.mjs';
import exzellenzzentrum from './exzellenzzentrum.mjs';
import studitum from './studitum.mjs';

export const MODELS = [mw, shellA, shellB, shellC, forecourt, exzellenzzentrum, studitum];
