import React from "react";
import Link from "next/link";
import styles from "./not-found.module.css";

/**
 * Custom 404 page shown when a route does not match. Provides a link back to home.
 */
export default function NotFound() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>404</h1>
      <p className={styles.description}>Pagina non trovata · Page not found</p>
      <Link href="/" className={styles.link}>
        Torna alla home · Back to home
      </Link>
    </div>
  );
}
