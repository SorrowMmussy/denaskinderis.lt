/* Every stop on the line, by the id of its section in index.html.

   A stop is a small object. Everything in it is optional except `spots` and `hour`:
     spots      places on its platform, in man heights right of the parked engine; `arrive` is where he first stands
     hour       the colour of the light there and how strong it is: the train and he are washed with it
     setUp      called once; given `say` (put words in his bubble) and `act` (take over his body)
     open       called with the name of the toy that is on the table now, or null
     far        draws on the painting        platform   draws behind him
     front      draws in front of him        lights     draws after the evening wash: things that glow
   The four that draw are given (ctx, stop, time, { head, hand }): the last is where his head and hand are. */

import { adroiti } from './stops/adroiti.js';
import { dkit } from './stops/dkit.js';
import { doors } from './stops/doors.js';
import { hello } from './stops/hello.js';
import { kaunas } from './stops/kaunas.js';
import { proga } from './stops/proga.js';
import { pvcase } from './stops/pvcase.js';
import { serbia } from './stops/serbia.js';
import { uk } from './stops/uk.js';
import { workshop } from './stops/workshop.js';

export const STOPS = { doors, uk, kaunas, pvcase, adroiti, dkit, proga, workshop, hello };

/* Things that happen on a ride between two stops, by the id of that section. */
export const LEGS = { serbia };
