import InfoFrame from '@/components/info/InfoFrame';
import BlogCard from '@/components/info/BlogCard';
import { BLOG_POSTS } from '@/data/blogPosts';

export default function Blog() {
  return (
    <InfoFrame eyebrow="Blog Konvertin" title="Catatan kecil untuk urusan file yang besar." intro="Panduan praktis, penjelasan privasi, dan catatan produk. Baca sesuai kebutuhan, lalu langsung buka tool yang relevan." aside="Tips yang bisa dipakai.">
      <div className="info-posts">{BLOG_POSTS.map(post => <BlogCard key={post.title} post={post} />)}</div>
    </InfoFrame>
  );
}