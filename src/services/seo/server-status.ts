import { InjectionToken } from '@angular/core';

/** Sets the status of the answer while a page is made on the server, see server.ts. Not there in the browser. */
export const SERVER_STATUS = new InjectionToken<(status: number) => void>('SERVER_STATUS');
