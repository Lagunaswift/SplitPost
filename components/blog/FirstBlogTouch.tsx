"use client";

import { useEffect } from "react";

const COOKIE_NAME = "first_blog_post";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export function FirstBlogTouch({ slug }: { slug: string }) {
  useEffect(() => {
    if (document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=`))) return;
    const value = encodeURIComponent(slug);
    document.cookie = `${COOKIE_NAME}=${value};path=/;max-age=${MAX_AGE_SECONDS};SameSite=Lax`;
  }, [slug]);

  return null;
}
