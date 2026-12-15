import { ApiErrorEnvelope, LOCALE_HEADER, WEB_CHINESE } from '@asobeast/shared';
import type { Request, Response } from 'express';
import catalog from './zh-CN.json';

const phrases = new Map(Object.entries(catalog));
const slots = /\{(\d+)\}/g;
const templates = Array.from(phrases.entries()).flatMap(([source, target]) => {
  const pieces = source.split(/\{\d+\}/);
  if (
    pieces.length === 1 ||
    pieces.some((piece, i) => !piece && i && i < pieces.length - 1)
  )
    return [];
  if (pieces.join('').trim().length < 7) return [];
  return [{ pieces, target }];
});

function phrase(input: string): string | undefined {
  const direct = phrases.get(input);
  if (direct) return direct;
  if (input.length > 4096) return;
  for (const { pieces, target } of templates) {
    if (!input.startsWith(pieces[0]) || !input.endsWith(pieces.at(-1)!))
      continue;
    let cursor = pieces[0].length;
    const values: string[] = [];
    for (let i = 1; i < pieces.length; i++) {
      const end =
        i === pieces.length - 1
          ? input.length - pieces[i].length
          : input.indexOf(pieces[i], cursor);
      if (end < cursor) break;
      values.push(input.slice(cursor, end));
      cursor = end + pieces[i].length;
    }
    if (values.length === pieces.length - 1)
      return target.replace(slots, (_, index) => values[Number(index)]);
  }
}

const fields = new Map(
  Object.entries({
    email: '邮箱',
    password: '密码',
    next: '新密码',
    current: '当前密码',
    name: '名称',
    keyword: '关键词',
    keywords: '关键词',
    country: '国家或地区',
    store: '商店',
    url: '链接',
    code: '验证码',
    token: '令牌',
    appId: '应用 ID',
    title: '标题',
    description: '描述',
    page: '页码',
    limit: '数量限制',
    version: '版本',
    timeZone: '时区',
  }),
);
const validation = new Map(
  Object.entries({
    'must be an email': '格式不正确',
    'must be a string': '必须是文本',
    'must be a URL address': '必须是有效的网址',
    'must be an integer number': '必须为整数',
    'should not be empty': '不能为空',
    'must be an array': '必须是列表',
    'must be a boolean value': '必须为布尔值',
    'must be a UUID': '必须为有效的 UUID',
  }),
);

function translateIssue(input: string): string {
  const direct = phrase(input);
  if (direct) return direct;
  const match = /^([\w.]+) (.+)$/.exec(input);
  if (!match) return input;
  const [, key, rest] = match;
  const field = fields.get(key) ?? key;
  const rule = validation.get(rest);
  if (rule) return field + rule;
  const length =
    /^must be (longer than or equal to|shorter than or equal to) (\d+) characters$/.exec(
      rest,
    );
  if (length)
    return (
      field +
      (length[1].startsWith('long') ? '至少需要' : '最多允许') +
      length[2] +
      ' 个字符'
    );
  const bound = /^must not be (less|greater) than (.+)$/.exec(rest);
  if (bound)
    return field + (bound[1] === 'less' ? '不能小于' : '不能大于') + bound[2];
  return input;
}

export function wantsChinese(request: Request): boolean {
  return (
    !request.headers?.authorization &&
    request.headers?.[LOCALE_HEADER.toLowerCase()] === WEB_CHINESE
  );
}

export function localizeFailure(
  request: Request,
  response: Response,
  error: ApiErrorEnvelope,
): ApiErrorEnvelope {
  if (!wantsChinese(request)) return error;
  response.setHeader('Content-Language', WEB_CHINESE);
  response.setHeader('Cache-Control', 'private, no-store');
  response.vary(LOCALE_HEADER);
  const source = error.message;
  const message =
    phrase(source) ?? source.split(', ').map(translateIssue).join('，');
  const field = /^(email|password|next|current)\b/i
    .exec(source)?.[1]
    .toLowerCase();
  const authField =
    source === 'Invalid current password'
      ? 'current'
      : field === 'next' || field === 'password'
        ? 'password'
        : field === 'email' || field === 'current'
          ? field
          : undefined;
  return { ...error, message, ...(authField ? { authField } : {}) };
}

const copyKeys = new Set([
  'message',
  'recommendation',
  'hint',
  'detail',
  'suggestedAction',
  'guidance',
  'headline',
]);
export function localizeReport(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(localizeReport);
  if (
    !value ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      typeof item === 'string'
        ? copyKeys.has(key)
          ? (phrase(item) ?? item)
          : item
        : localizeReport(item),
    ]),
  );
}
