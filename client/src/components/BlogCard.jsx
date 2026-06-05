import { Link } from "react-router-dom";

export function BlogCard({ url, title, description, date, thumbnail }) {
  return (
    <Link to={url} className="group block relative border border-white/10 rounded-xl overflow-hidden hover:border-white/20 transition-all duration-300 bg-white/5 backdrop-blur-sm">
      <div className="flex flex-col">
        {thumbnail ? (
          <div className="relative w-full h-48 overflow-hidden">
            <img src={thumbnail} alt={title} className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105" />
          </div>
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
            <span className="text-4xl">📝</span>
          </div>
        )}
        <div className="p-6 flex flex-col gap-2">
          <h3 className="text-xl font-semibold text-white group-hover:text-blue-400 transition-colors">
            {title}
          </h3>
          <p className="text-white/50 text-sm line-clamp-2">{description}</p>
          <time className="block text-sm font-medium text-white/40">{date}</time>
        </div>
      </div>
    </Link>
  );
}
