import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { readDatabaseEnvironment } from '../config/environment.config.js';
import { databaseOptions } from './database.config.js';

export default new DataSource(databaseOptions(readDatabaseEnvironment(process.env)));
