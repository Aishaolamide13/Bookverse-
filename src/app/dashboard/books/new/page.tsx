import Link from "next/link";
import { redirect } from "next/navigation";
import { BookForm } from "@/components/BookForm";
import { Mascot } from "@/components/Mascot";
import { Icon } from "@/components/Icon";
import { getCurrentUser } from "@/lib/auth";
import { blobConfigured } from "@/lib/blob";

export const metadata = { title: "New book" };

export default async function NewBookPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/books/new");
  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>The atelier</div>
          <h1>Set a new book on the desk.</h1>
          <p className="muted" style={{ marginTop: 6 }}>Save it as a draft now. Publish when the cover, manuscript and sample feel right.</p>
        </div>
        <Link href="/dashboard/books" className="btn btn-ghost btn-sm"><Icon name="arrow" size={14} style={{ transform: "rotate(180deg)" }} /> My books</Link>
      </div>
      <div className="notice" style={{ marginBottom: 20 }}>
        <Mascot size={30} mood="wave" />
        <div>
          <b>Take your time.</b> BookVerse checks the file type and size, keeps drafts private, and never publishes without your word.
        </div>
      </div>
      <BookForm ownerId={user.id} blobUploads={blobConfigured()} />
    </>
  );
}
