import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { TEAM_INFO } from '../data/site';
import { PageHeader } from '../components/PageHeader';
import { useAnalytics } from '../context/AnalyticsContext';

const FIELD_CLS =
  'mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary';

const CONTACT_CARDS = [
  { t: 'Email', v: TEAM_INFO.email },
  { t: 'Số điện thoại', v: TEAM_INFO.phone },
  { t: 'Địa chỉ', v: TEAM_INFO.address },
];

export function ContactPage() {
  const { syncCustomer } = useAnalytics();
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      message.length < 10
    ) {
      setError(
        'Vui lòng nhập họ tên, email hợp lệ và nội dung ít nhất 10 ký tự.'
      );
      return;
    }

    setError('');
    setSubmittedName(name);
    void syncCustomer({ name, email });
    form.reset();
    toast.success('Đã ghi nhận tin nhắn (mô phỏng)');
  }

  return (
    <>
      <PageHeader title="Liên hệ CERAVE SKINCARE" subtitle="CERAVE SKINCARE" />

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {CONTACT_CARDS.map((card) => (
            <div key={card.t} className="rounded-md border p-6">
              <h2 className="text-sm font-semibold text-primary">{card.t}</h2>
              <p className="mt-3 font-medium">{card.v}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 rounded-md border p-6"
          >
            <h2 className="text-lg font-bold">Gửi tin nhắn</h2>
            <label className="block text-sm">
              Họ và tên
              <input name="name" className={FIELD_CLS} />
            </label>
            <label className="block text-sm">
              Email
              <input name="email" type="email" className={FIELD_CLS} />
            </label>
            <label className="block text-sm">
              Nội dung
              <textarea name="message" rows={5} className={FIELD_CLS} />
            </label>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {submittedName && (
              <p className="rounded-md bg-accent p-3 text-sm">
                Cảm ơn {submittedName}! Tin nhắn đã được ghi nhận trên website
                mô phỏng. Nội dung không được gửi đi thực tế.
              </p>
            )}

            <button
              type="submit"
              className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Gửi thông tin
            </button>
          </form>

          <div className="h-fit rounded-md bg-accent p-6">
            <h2 className="font-semibold">Thông tin</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Nhóm</dt>
                <dd className="font-medium">{TEAM_INFO.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Môn học</dt>
                <dd className="font-medium">{TEAM_INFO.course}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Giảng viên</dt>
                <dd className="font-medium">{TEAM_INFO.lecturer}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Thành viên</dt>
                <dd>
                  <ol className="mt-1 grid list-decimal gap-x-6 pl-5 font-medium sm:grid-cols-2">
                    {TEAM_INFO.members.map((member) => (
                      <li key={member}>{member}</li>
                    ))}
                  </ol>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
