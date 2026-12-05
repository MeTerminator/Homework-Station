import { useSession } from "@/app/providers/session-provider";
import { BindingInstructions } from "@/components/binding-instructions";
import { Confirm } from "@/components/feedback/confirm";
import { LoadState } from "@/components/feedback/load-state";
import { Field } from "@/components/form/field";
import { PageHeading } from "@/components/page-heading";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_QQ_BINDING_INSTRUCTIONS } from "@/lib/qq-binding";
import { Input } from "@/components/ui/input";
import { useData } from "@/hooks/use-data";
import { perform } from "@/lib/actions";
import { api, json } from "@/lib/api/client";
import { brandingURL } from "@/lib/api/urls";
import type { Settings } from "@/types/models";
import { Save } from "lucide-react";
import { useEffect, useState } from "react";
export function SettingsPage() {
  const q = useData(() => api<Settings>("/admin/settings"));
  const [form, setForm] = useState<Settings>({});
  const [resendOpen, setResendOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const { refreshTitle } = useSession();
  useEffect(() => {
    if (q.data) setForm(q.data);
  }, [q.data]);
  const set = (k: string, v: string) => setForm((current) => ({ ...current, [k]: v }));
  const [uploading, setUploading] = useState(false);
  const upload = async (key: string, file: File) => {
    setUploading(true);
    await perform(async () => {
      if (file.size > 2 * 1024 ** 2) throw new Error("图片不能超过 2MB");
      const body = new FormData();
      body.append("image", file);
      const result = await api<{ url: string }>("/admin/settings/images", {
        method: "POST",
        body,
      });
      set(key, result.url);
    });
    setUploading(false);
  };
  return (
    <>
      <PageHeading title="站点设置" description="管理站点信息、上传规则与账号绑定。" />
      <LoadState {...q} retry={q.reload}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setBusy(true);
            perform(async () => {
              await api("/admin/settings", json("PUT", form));
              await refreshTitle();
              q.reload();
            }, "设置已保存").finally(() => setBusy(false));
          }}
        >
          <Panel title="基础设置">
            <div className="form-grid">
              <Field
                label="站点标题"
                hint="显示在登录页和导航栏，支持中文或英文，最多 120 个字符。"
              >
                <Input
                  required
                  disabled={busy}
                  maxLength={120}
                  value={form.site_title || ""}
                  onChange={(e) => set("site_title", e.target.value)}
                />
              </Field>
              <Field label="网站标题" hint="浏览器标签页显示的标题；留空时使用站点标题。">
                <Input
                  maxLength={120}
                  value={form.browser_title || ""}
                  onChange={(e) => set("browser_title", e.target.value)}
                  disabled={busy}
                  placeholder={form.site_title || "作业驿站"}
                />
              </Field>
              {(
                [
                  ["site_logo", "页面 Logo"],
                  ["site_icon", "站点图标（Icon）"],
                ] as const
              ).map(([key, label]) => (
                <div className="stack" key={key}>
                  <Field
                    label={`${label}地址`}
                    hint="填写 HTTP(S) 图片链接或站内路径；留空恢复默认。"
                  >
                    <Input
                      value={form[key] || ""}
                      onChange={(e) => set(key, e.target.value)}
                      disabled={busy || uploading}
                      placeholder="https://example.com/image.png"
                    />
                  </Field>
                  <Field
                    label={`上传${label}`}
                    hint="支持 PNG、JPEG、GIF、WebP，最大 2MB、400 万像素；上传后点击保存设置生效。Icon 建议使用正方形图片。"
                  >
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/gif,image/webp"
                      disabled={busy || uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void upload(key, file);
                      }}
                    />
                  </Field>
                  {form[key] && (
                    <img
                      className="branding-preview"
                      src={brandingURL(form[key])}
                      alt={`${label}预览`}
                    />
                  )}
                  {form[key] && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy || uploading}
                      onClick={() => set(key, "")}
                    >
                      恢复默认{label}
                    </Button>
                  )}
                </div>
              ))}
              <Field label="用户注册">
                <select
                  value={form.registration_enabled || "true"}
                  onChange={(e) => set("registration_enabled", e.target.value)}
                >
                  <option value="true">允许新用户注册</option>
                  <option value="false">关闭注册</option>
                </select>
              </Field>
            </div>
          </Panel>
          <Panel title="附件与头像">
            <div className="form-grid">
              <Field
                label="默认允许的附件后缀"
                hint="逗号分隔，留空允许全部。此设置用于新作业和用户附件库。"
              >
                <Input
                  value={form.default_extensions || ""}
                  onChange={(e) => set("default_extensions", e.target.value)}
                  placeholder="pdf, zip, docx"
                />
              </Field>
              <Field label="默认作业附件最大大小（MB）">
                <Input
                  type="number"
                  min={0.01}
                  max={10240}
                  step="any"
                  value={+(form.default_max_size || 0) / 1024 ** 2}
                  onChange={(e) =>
                    set(
                      "default_max_size",
                      String(Math.round(+e.target.value * 1024 ** 2)),
                    )
                  }
                />
              </Field>
              <Field
                label="头像上传最大大小（MB）"
                hint="后端会将图片转为 WebP 保存，图片最多 2500 万像素。"
              >
                <Input
                  type="number"
                  min={0.01}
                  max={10240}
                  step="any"
                  value={+(form.avatar_max_size || 0) / 1024 ** 2}
                  onChange={(e) =>
                    set(
                      "avatar_max_size",
                      String(Math.round(+e.target.value * 1024 ** 2)),
                    )
                  }
                />
              </Field>
            </div>
            <div className="form-grid" style={{ marginTop: 18 }}>
              <Field
                label="上传临时文件清理"
                hint="默认 7 天。按最后一次上传或续传时间计算，仅自动清理超时且未完成上传的附件及分片，不影响已完成的附件与头像。月按 30 天计算；保存后生效，后台每秒至每分钟检查一次。"
              >
                <Input
                  aria-label="上传临时文件保留时长"
                  type="number"
                  min={1}
                  step={1}
                  required
                  disabled={busy}
                  value={form.upload_cleanup_value ?? "7"}
                  onChange={(e) => set("upload_cleanup_value", e.target.value)}
                />
              </Field>
              <Field label="清理时间单位" hint="支持秒、分钟、小时、天、周、月。">
                <select
                  aria-label="上传临时文件保留时长单位"
                  disabled={busy}
                  value={form.upload_cleanup_unit ?? "day"}
                  onChange={(e) => set("upload_cleanup_unit", e.target.value)}
                >
                  <option value="second">秒</option>
                  <option value="minute">分钟</option>
                  <option value="hour">小时</option>
                  <option value="day">天</option>
                  <option value="week">周</option>
                  <option value="month">月</option>
                </select>
              </Field>
            </div>
          </Panel>
          <Panel title="实名认证">
            <div className="form-grid">
              <Field
                label="学号格式（正则表达式）"
                hint="使用 Go（RE2）正则语法，不带 / 分隔符，自动匹配整个学号。默认 ^[0-9]{10}$；字母加数字示例：^[A-Z]{2}[0-9]{8}$。学号最多 128 个字符。"
              >
                <Input
                  required
                  disabled={busy}
                  maxLength={1024}
                  value={form.realname_student_no_pattern ?? ""}
                  placeholder="^[0-9]{10}$"
                  onChange={(e) => set("realname_student_no_pattern", e.target.value)}
                />
              </Field>
              <Field
                label="学号输入框占位提示（placeholder）"
                hint="显示在实名认证的学号输入框中，也用于学号格式错误提示。"
              >
                <Input
                  required
                  disabled={busy}
                  maxLength={200}
                  value={form.realname_student_no_placeholder ?? ""}
                  placeholder="10 位数字学号"
                  onChange={(e) => set("realname_student_no_placeholder", e.target.value)}
                />
              </Field>
              <Field
                full
                label="认证 API URL"
                hint="留空关闭实名认证。通过 GET 请求调用，{id} 替换为学号、{name} 替换为姓名，参数自动进行 URL 编码。"
              >
                <Input
                  value={form.realname_api_url || ""}
                  placeholder="https://example.com/verify?id={id}&name={name}"
                  onChange={(e) => set("realname_api_url", e.target.value)}
                />
              </Field>
              <Field
                label="成功判断字段"
                hint="支持嵌套路径与数组下标，例如 success、data.success、results.0.ok。"
              >
                <Input
                  required
                  value={form.realname_success_field || ""}
                  placeholder="success"
                  onChange={(e) => set("realname_success_field", e.target.value)}
                />
              </Field>
              <Field
                label="成功字段的期望值"
                hint={'填写 JSON 值，例如 true、0、200 或 "ok"；字符串必须加双引号。'}
              >
                <Input
                  required
                  value={form.realname_success_value ?? ""}
                  placeholder="true"
                  onChange={(e) => set("realname_success_value", e.target.value)}
                />
              </Field>
              <Field label="返回学号字段" hint="返回的学号仍须与用户输入一致。">
                <Input
                  required
                  value={form.realname_id_field || ""}
                  placeholder="data.id"
                  onChange={(e) => set("realname_id_field", e.target.value)}
                />
              </Field>
              <Field label="返回姓名字段" hint="返回的姓名仍须与用户输入一致。">
                <Input
                  required
                  value={form.realname_name_field || ""}
                  placeholder="data.name"
                  onChange={(e) => set("realname_name_field", e.target.value)}
                />
              </Field>
            </div>
          </Panel>
          <Panel title="QQ 绑定">
            <div className="stack">
              <Field
                label="绑定说明"
                hint={
                  "显示在个人信息页的 QQ 绑定表单上方。用一对反引号包裹指令，例如 `/绑定码`，会显示为不带圆点的标签；支持换行，最多 2000 个字符。"
                }
              >
                <Textarea
                  required
                  disabled={busy}
                  rows={4}
                  maxLength={2000}
                  value={form.qq_binding_instructions ?? DEFAULT_QQ_BINDING_INSTRUCTIONS}
                  onChange={(e) => set("qq_binding_instructions", e.target.value)}
                />
              </Field>
              <div>
                <p className="small muted">说明预览</p>
                <BindingInstructions
                  text={form.qq_binding_instructions ?? DEFAULT_QQ_BINDING_INSTRUCTIONS}
                />
              </div>
              <Field
                label="绑定码 Secret"
                hint="至少 32 个字符，与 NoneBot 插件 HOMEWORK_BINDING_SECRET 保持一致。修改后，尚未使用的旧绑定码将失效。"
              >
                <Input
                  type="password"
                  autoComplete="off"
                  value={form.binding_secret || ""}
                  onChange={(e) => set("binding_secret", e.target.value)}
                  minLength={32}
                  required
                />
              </Field>
            </div>
          </Panel>
          <Panel title="QQ 评论通知">
            <div className="stack">
              <Field
                label="NoneBot 通知 API 地址"
                hint="完整 HTTP(S) 地址，包含插件监听路径；留空暂停队列。保存后生效。"
              >
                <Input
                  type="url"
                  value={form.qq_notification_url || ""}
                  placeholder="http://127.0.0.1:8080/homework/notifications"
                  onChange={(e) => set("qq_notification_url", e.target.value)}
                />
              </Field>
              <Field
                label="通知 Secret"
                hint="至少 32 个字符，与插件 HOMEWORK_NOTIFICATION_SECRET 一致。"
              >
                <Input
                  type="password"
                  autoComplete="off"
                  minLength={32}
                  value={form.qq_notification_secret || ""}
                  onChange={(e) => set("qq_notification_secret", e.target.value)}
                />
              </Field>
              <p className="small muted">
                每秒检查队列，每条通知随机等待 1–3
                秒；已绑定且开启通知的用户优先通过好友私聊接收，非好友尝试共同群临时私聊。历史管理员评论也会自动排队。
              </p>
              <div>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => {
                    setConfirmation("");
                    setResendOpen(true);
                  }}
                >
                  高危操作：重新发送所有评论通知
                </Button>
              </div>
            </div>
          </Panel>
          <div>
            <Button type="submit" disabled={busy || uploading}>
              <Save size={16} />
              {uploading ? "图片上传中…" : busy ? "保存中…" : "保存设置"}
            </Button>
          </div>
        </form>
      </LoadState>
      <Confirm
        open={resendOpen}
        onClose={() => setResendOpen(false)}
        title="再次确认：重新发送所有评论通知"
        description="这会将全部历史管理员评论重新加入队列，已收到过通知的用户可能再次收到大量私聊。请输入“重新发送所有评论通知”，再点击确认。"
        onConfirm={async () => {
          if (confirmation !== "重新发送所有评论通知") throw new Error("确认文字不匹配");
          await api(
            "/admin/settings/notifications/resend-all",
            json("POST", { confirmation }),
          );
        }}
      >
        <Field label="确认文字">
          <Input
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
        </Field>
      </Confirm>
    </>
  );
}
