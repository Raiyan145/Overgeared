export interface EmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbedSpec {
  title: string;
  description?: string;
  color: number;
  fields?: EmbedField[];
  thumbnail?: string;
  image?: string;
  footer?: string;
}

export interface InteractiveButtonSpec {
  id: string;
  label: string;
  style: 'primary' | 'secondary' | 'success' | 'danger';
  disabled?: boolean;
  command: string;
  args?: Record<string, unknown>;
}

export interface InteractiveSelectOption {
  label: string;
  value: string;
  description?: string;
}

export interface InteractiveSelectSpec {
  id: string;
  placeholder: string;
  command: string;
  argKey: string;
  options: InteractiveSelectOption[];
}

export interface CommandResponse {
  ok: boolean;
  command: string;
  embed: DiscordEmbedSpec;
  buttons?: InteractiveButtonSpec[];
  selectMenu?: InteractiveSelectSpec;
  ephemeral?: boolean;
  data?: Record<string, unknown>;
}
