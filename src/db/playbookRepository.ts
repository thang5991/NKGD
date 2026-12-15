import { dbDelete, dbGetAll, dbPut, STORES } from './indexedDb';
import { PlaybookSetup } from '../types/playbook';

export async function getAllSetups(): Promise<PlaybookSetup[]> {
  const list = await dbGetAll<PlaybookSetup>(STORES.setups);
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveSetup(setup: PlaybookSetup): Promise<void> {
  await dbPut(STORES.setups, setup);
}

export async function deleteSetup(id: string): Promise<void> {
  await dbDelete(STORES.setups, id);
}
