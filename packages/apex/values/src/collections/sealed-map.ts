// A Map that takes entries until it is sealed, then refuses every change: what the store's frozen seed layer is made of (docs/explanation/design/data.md).

export class SealedMap<K, V> extends Map<K, V> {
  #sealed = false;
  override set(key: K, value: V): this {
    if (this.#sealed) throw new TypeError('the seed layer is frozen');
    return super.set(key, value);
  }
  override delete(key: K): boolean {
    if (this.#sealed) throw new TypeError('the seed layer is frozen');
    return super.delete(key);
  }
  override clear(): void {
    if (this.#sealed) throw new TypeError('the seed layer is frozen');
    super.clear();
  }
  seal(): this {
    this.#sealed = true;
    return this;
  }
}
