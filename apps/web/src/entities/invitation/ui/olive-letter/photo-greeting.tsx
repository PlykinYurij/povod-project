import Image from "next/image";
import styles from "./photo-greeting.module.css";

export type PhotoGreetingContent = {
  photoUrl?: string;
  photoAlt?: string;
  greeting: string;
  message: string;
  signOff: string;
};

export function PhotoGreeting({
  content,
  signature,
}: {
  content: PhotoGreetingContent;
  signature: string;
}) {
  return (
    <section className={styles.section} aria-labelledby="olive-greeting">
      <div className={styles.panel}>
        {content.photoUrl && (
          <Image
            src={content.photoUrl}
            unoptimized={
              content.photoUrl.startsWith("blob:") ||
              content.photoUrl.startsWith("/cover/")
            }
            alt={content.photoAlt ?? ""}
            fill
            sizes="(max-width: 62rem) 100vw, 62rem"
            className={styles.photo}
          />
        )}
        <div className={styles.copy}>
          <h2 id="olive-greeting">{content.greeting}</h2>
          <p className={styles.message}>{content.message}</p>
          <p className={styles.signature}>
            {content.signOff}
            <br />
            {signature}
          </p>
        </div>
      </div>
    </section>
  );
}
