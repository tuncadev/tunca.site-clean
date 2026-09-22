import { publicMetadata } from "../../../../shared/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { EnquiryForm } from "../../../../shared/enquiry-form";
import copy from "../../../../shared/enquiry-copy.json";
import { PageIntro } from "@/components/typography/page-intro";
export const metadata: Metadata = { title: "Discuss a project or role", ...publicMetadata("Discuss a project or role", "Share a project brief or employment offer with Ozgur Murat Tunca.", "/simple/discuss-project/") };
export default function DiscussProjectPage() {
  return <div className="container simple-page"><PageIntro eyebrow="Projects & opportunities" title={copy.en.briefTitle}><p>{copy.en.briefIntro}</p></PageIntro>
    <EnquiryForm mode="brief" theme="simple" /><Link className="text-link" href="/contact">Just a quick question? Send a short message ↗</Link></div>;
}
