import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function BlogCard({ post }) {
  return (
    <article className="info-card flex flex-col">
      <div className="info-post-meta"><span className="info-index">{post.tag}</span><time dateTime={post.date}>{new Date(`${post.date}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</time></div>
      <h2>{post.title}</h2>
      {post.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <Link className="info-link mt-auto pt-3" to={post.tool}>{post.link}<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </article>
  );
}