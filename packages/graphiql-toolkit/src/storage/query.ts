import type { OperationTypeNode } from 'graphql';
import { StorageAPI } from './base';

export type Operation = `${OperationTypeNode}`;

export type QueryStoreItem = {
  /**
   * Identifies a saved item, so that items with the same contents can be told
   * apart. Items saved before it was added have no `id`.
   */
  id?: string;
  query?: string;
  variables?: string;
  headers?: string;
  operationName?: string;
  operation?: Operation;
  label?: string;
  favorite?: boolean;
};

function isSameItem(a: QueryStoreItem, b: QueryStoreItem) {
  if (a.id !== undefined && b.id !== undefined) {
    return a.id === b.id;
  }
  return (
    a.query === b.query &&
    a.variables === b.variables &&
    a.headers === b.headers &&
    a.operationName === b.operationName
  );
}

export class QueryStore {
  items: Array<QueryStoreItem>;

  constructor(
    private key: string,
    private storage: StorageAPI,
    private maxSize: number | null = null,
  ) {
    this.items = this.fetchAll();
  }

  get length() {
    return this.items.length;
  }

  contains(item: QueryStoreItem) {
    return this.items.some(x => isSameItem(x, item));
  }

  edit(item: QueryStoreItem, index?: number) {
    const found = typeof index === 'number' ? this.items[index] : undefined;
    if (found && isSameItem(found, item)) {
      this.items.splice(index!, 1, item);
      this.save();
      return;
    }

    const itemIndex = this.items.findIndex(x => isSameItem(x, item));
    if (itemIndex !== -1) {
      this.items.splice(itemIndex, 1, item);
      this.save();
    }
  }

  delete(item: QueryStoreItem) {
    const itemIndex = this.items.findIndex(x => isSameItem(x, item));
    if (itemIndex !== -1) {
      this.items.splice(itemIndex, 1);
      this.save();
    }
  }

  fetchRecent() {
    return this.items.at(-1);
  }

  fetchAll() {
    const raw = this.storage.get(this.key);
    if (raw) {
      return JSON.parse(raw)[this.key] as Array<QueryStoreItem>;
    }
    return [];
  }

  push(item: QueryStoreItem) {
    const items = [...this.items, item];

    if (this.maxSize && items.length > this.maxSize) {
      items.shift();
    }

    for (let attempts = 0; attempts < 5; attempts++) {
      const response = this.storage.set(
        this.key,
        JSON.stringify({ [this.key]: items }),
      );
      if (!response?.error) {
        this.items = items;
      } else if (response.isQuotaError && this.maxSize) {
        // Only try to delete last items on LRU stores
        items.shift();
      } else {
        return; // We don't know what happened in this case, so just bailing out
      }
    }
  }

  save() {
    this.storage.set(this.key, JSON.stringify({ [this.key]: this.items }));
  }
}
