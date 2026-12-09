
import { Client, Account, TablesDB, Storage } from 'appwrite';

const client = new Client()
  .setEndpoint('https://nyc.cloud.appwrite.io/v1')
  .setProject('6b194308003ac80ea2fb');

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);
