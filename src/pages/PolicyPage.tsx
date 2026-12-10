import { useEffect } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { POLICIES, findPolicy } from '../data/site';
import { PageHeader } from '../components/PageHeader';

export function PolicyPage() {
  const { slug = '' } = useParams();
  const policy = findPolicy(slug);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  if (!policy) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy trang chính sách</h1>
        <Link
          to="/chinh-sach/huong-dan-mua-hang"
          className="mt-6 inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
        >
          Xem hướng dẫn mua hàng
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader title={policy.title} subtitle={policy.intro} />

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex flex-col gap-1 text-sm">
          {POLICIES.map((item) => (
            <NavLink
              key={item.slug}
              to={`/chinh-sach/${item.slug}`}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 transition-colors hover:bg-accent ${
                  isActive ? 'bg-accent font-medium text-primary' : ''
                }`
              }
            >
              {item.title}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-8">
          {policy.sections.map((section) => (
            <div key={section.h}>
              <h2 className="text-lg font-bold">{section.h}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {section.items.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
