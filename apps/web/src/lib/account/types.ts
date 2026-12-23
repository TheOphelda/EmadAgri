export type AccountRole = "producer" | "buyer";
export type AccountValues = {
  displayName: string;
  phone: string;
  email: string;
  region: string;
  town: string;
  address: string;
  organization: string;
  buyerType: "individual" | "business";
  notificationView: "all" | "unread";
  reduceMotion: boolean;
};
export type AccountRecord = AccountValues & {
  id: string;
  role: AccountRole;
  version: number;
  updatedAt?: string;
};
export type AccountErrors = Partial<Record<keyof AccountValues, string>>;
