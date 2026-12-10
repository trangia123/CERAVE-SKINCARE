import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';

const PILLARS = [
  {
    t: 'Sứ mệnh',
    d: 'Giúp người dùng tiếp cận chu trình chăm sóc da đơn giản, đúng nhu cầu, với thông tin sản phẩm minh bạch và dễ hiểu.',
  },
  {
    t: 'Tầm nhìn',
    d: 'Trở thành mô hình cửa hàng mỹ phẩm trực tuyến tối giản, thân thiện, đặt trải nghiệm và sự an tâm của khách hàng lên hàng đầu.',
  },
  {
    t: 'Đối tượng khách hàng',
    d: 'Sinh viên, người đi làm 18–35 tuổi muốn chăm sóc da cơ bản; người có da khô, da dầu, da nhạy cảm cần sản phẩm dịu nhẹ.',
  },
  {
    t: 'Định hướng sản phẩm',
    d: 'Tập trung vào 4 nhóm thiết yếu: sữa rửa mặt, kem dưỡng ẩm, kem chống nắng và serum — chứa ceramide hỗ trợ hàng rào bảo vệ da.',
  },
];

const VALUES = [
  {
    t: 'Hàng rào bảo vệ da',
    d: 'Ceramide là một thành phần quan trọng trong hàng rào tự nhiên của da.',
  },
  {
    t: 'Dưỡng ẩm mỗi ngày',
    d: 'Một chu trình phù hợp giúp duy trì cảm giác mềm mại và dễ chịu.',
  },
  {
    t: 'Tối giản, có chọn lọc',
    d: 'Bắt đầu từ những bước cơ bản, rồi bổ sung theo nhu cầu của làn da.',
  },
];

export function AboutPage() {
  return (
    <>
      <PageHeader
        title="Chăm sóc da từ những điều giản đơn"
        subtitle="CERAVE SKINCARE - Đồng hành cùng làn da khỏe mạnh mỗi ngày."
      />

      <section className="mx-auto max-w-3xl space-y-5 px-6 py-16 leading-relaxed text-muted-foreground">
        <p className="text-xs font-semibold tracking-[0.3em] text-primary">
          CÂU CHUYỆN THƯƠNG HIỆU
        </p>
        <h2 className="text-3xl font-bold text-foreground">
          Hiểu làn da hơn, chăm sóc đúng cách hơn.
        </h2>
        <p>
          CERAVE SKINCARE là điểm đến chuyên biệt dành cho những ai theo đuổi chu
          trình chăm sóc da an toàn, lành tính và chuẩn khoa học.
        </p>
        <p>
          Chúng tôi tin rằng một làn da khỏe đẹp không bắt đầu từ những bước
          dưỡng cầu kỳ, mà từ sự thấu hiểu và tôn trọng hàng rào bảo vệ tự nhiên
          của da. Với triết lý tối giản xoay quanh 3 bước nền tảng: Làm sạch dịu
          nhẹ – Dưỡng ẩm chuyên sâu – Bảo vệ toàn diện, chúng tôi giúp bạn dễ
          dàng tìm thấy giải pháp phù hợp nhất với tình trạng da riêng biệt của
          mình.
        </p>
        <div className="space-y-2 rounded-md bg-muted p-4 text-sm">
          <p className="font-semibold text-foreground">
            Về CeraVe – Dược mỹ phẩm hàng đầu từ Hoa Kỳ
          </p>
          <p>
            Được nghiên cứu và phát triển cùng các bác sĩ da liễu tại Hoa Kỳ từ
            năm 2005 (chính thức ra mắt năm 2006) và trực thuộc tập đoàn L’Oréal
            từ năm 2017, CeraVe đã trở thành biểu tượng chăm sóc da chuẩn y khoa
            được tin dùng trên toàn cầu.
          </p>
          <p>
            Sau 20 năm phát triển, CeraVe hiện đã có mặt tại hơn 65 quốc gia và
            tự hào giữ vững vị thế là thương hiệu chăm sóc da được các bác sĩ da
            liễu tại Mỹ khuyên dùng nhiều nhất. Điểm làm nên dấu ấn khác biệt của
            CeraVe chính là công thức chứa 3 loại Ceramide thiết yếu (1, 3, 6-II)
            kết hợp công nghệ giải phóng dưỡng chất MVE độc quyền — giúp phục
            hồi, củng cố hàng rào độ ẩm và nuôi dưỡng làn da khỏe mạnh suốt 24
            giờ từ sữa rửa mặt, kem dưỡng ẩm đến kem chống nắng.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-10 md:grid-cols-2">
        {PILLARS.map((item) => (
          <div key={item.t} className="rounded-md border p-6">
            <h3 className="text-lg font-semibold text-primary">{item.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {item.d}
            </p>
          </div>
        ))}
      </section>

      <h2 className="mx-auto max-w-6xl px-6 pb-6 text-2xl font-bold">
        Giá trị hoạt động
      </h2>
      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-16 md:grid-cols-3">
        {VALUES.map((item) => (
          <div key={item.t} className="rounded-md bg-accent p-6">
            <h3 className="font-semibold">{item.t}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{item.d}</p>
          </div>
        ))}
      </section>

      <div className="pb-20 text-center">
        <Link
          to="/san-pham"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Khám phá sản phẩm <ArrowRight className="size-4" />
        </Link>
      </div>
    </>
  );
}
