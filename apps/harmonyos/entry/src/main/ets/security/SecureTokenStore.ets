import { asset } from '@kit.AssetStoreKit';
import { util } from '@kit.ArkTS';

const TOKEN_ALIAS: string = 'com.fdehub.harmonyos.access-token.v1';

function toBytes(value: string): Uint8Array {
  return new util.TextEncoder().encodeInto(value);
}
function fromBytes(value: Uint8Array): string {
  const decoder = util.TextDecoder.create('utf-8', { ignoreBOM: true });
  return decoder.decodeToString(value, { stream: false });
}

export class SecureTokenStore {
  async read(): Promise<string> {
    const query: asset.AssetMap = new Map();
    query.set(asset.Tag.ALIAS, toBytes(TOKEN_ALIAS));
    query.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL);
    try {
      const results = await asset.query(query);
      return results.length === 0 ? '' : fromBytes(results[0].get(asset.Tag.SECRET) as Uint8Array);
    } catch (_error) {
      return '';
    }
  }

  async write(accessToken: string): Promise<void> {
    if (accessToken.length === 0 || accessToken.length > 900) {
      throw new Error('登录凭证格式不正确，无法安全保存。');
    }
    const query: asset.AssetMap = new Map();
    query.set(asset.Tag.ALIAS, toBytes(TOKEN_ALIAS));
    try {
      await asset.remove(query);
    } catch (_error) {
      // First login has no previous token.
    }
    const attributes: asset.AssetMap = new Map();
    attributes.set(asset.Tag.SECRET, toBytes(accessToken));
    attributes.set(asset.Tag.ALIAS, toBytes(TOKEN_ALIAS));
    attributes.set(asset.Tag.ACCESSIBILITY, asset.Accessibility.DEVICE_FIRST_UNLOCKED);
    await asset.add(attributes);
  }

  async clear(): Promise<void> {
    const query: asset.AssetMap = new Map();
    query.set(asset.Tag.ALIAS, toBytes(TOKEN_ALIAS));
    try {
      await asset.remove(query);
    } catch (_error) {
      // Clearing an absent token is idempotent.
    }
  }
}
