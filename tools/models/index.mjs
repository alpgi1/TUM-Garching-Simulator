// index.mjs: every hand-made model, in the order they are packed. tools/bake/models.mjs turns them into one file.
import mw from './mw.mjs';
import { shellA, shellB, shellC } from './u6.mjs';
import forecourt from './forecourt.mjs';
import mensa from './mensa.mjs';
import galileo from './galileo.mjs';
import mi, { hall as miHall } from './mi.mjs';
import exzellenzzentrum from './exzellenzzentrum.mjs';
import studitum from './studitum.mjs';
import { physics1, physics2, physics3 } from './physics.mjs';
import chemistry from './chemistry.mjs';
import mpp from './mpp.mjs';
import mpampe from './mpampe.mjs';
import mpq from './mpq.mjs';
import entrepreneurship from './entrepreneurship.mjs';
import kinderhaus from './kinderhaus.mjs';
import atomei from './atomei.mjs';
import frm2 from './frm2.mjs';
import frm2gate from './frm2gate.mjs';
import reactorfence from './reactorfence.mjs';
import esosupernova from './esosupernova.mjs';
import { esohq, esohq2013 } from './esohq.mjs';
import lrz from './lrz.mjs';
import ias from './ias.mjs';
import cbm from './cbm.mjs';
import ndb from './ndb.mjs';

export const MODELS = [mw, shellA, shellB, shellC, forecourt, mensa, galileo, mi, miHall, exzellenzzentrum, studitum, physics1, physics2, physics3, chemistry, atomei, frm2, frm2gate, reactorfence, esosupernova, esohq, esohq2013, lrz, ias, mpp, mpampe, mpq, cbm, ndb, entrepreneurship, kinderhaus];
