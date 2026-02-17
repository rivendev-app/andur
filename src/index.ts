#!/usr/bin/env node
import * as dotenv from 'dotenv';
import { setupCLI } from './cli';

dotenv.config();

setupCLI();
