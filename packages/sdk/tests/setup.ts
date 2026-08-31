/**
 * Global Jest setup for the @highflow/sdk test suite.
 *
 * Keeps the suite hermetic: no environment variables, no credentials and no
 * outbound network access are required to run `npm run test:sdk`.
 */

import { installNetworkGuard } from './helpers/network-guard';

process.env.NODE_ENV = 'test';

installNetworkGuard();
