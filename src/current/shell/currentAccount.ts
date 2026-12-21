import type { InjectionKey, Ref } from 'vue'

/** The replica's last account, including on pages whose address has no account id. */
export const CURRENT_ACCOUNT: InjectionKey<Readonly<Ref<string>>> = Symbol('current-account')
