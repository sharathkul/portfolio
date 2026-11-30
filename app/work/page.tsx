import type { Metadata } from "next";
import { ArrowDownRight, ArrowLeft, ArrowUpRight } from "lucide-react";
import { BriefDock } from "./BriefPrint";
import WorkAtmosphere from "./WorkAtmosphere";
import WorkExhibition from "./WorkExhibition";
import StudioRelay from "./StudioRelay";
import styles from "./Work.module.css";

export const metadata: Metadata = {
  title: "Creative work | Sharath Kulkarni",
  description: "Web design, product explainers, patient education and campaign creative by Sharath Kulkarni.",
};

export default function CreativeWork() {
  return (
    <div className={styles.page} id="top" data-creative-room>
      <a className={styles.skip} href="#websites">Skip to the work</a>
      <header className={styles.header}>
        <a className={styles.wordmark} href="/#websites-motion">Sharath Kulkarni</a>
        <nav aria-label="Creative portfolio">
          <a href="#websites">Websites</a>
          <a href="#films">Motion &amp; campaigns</a>
        </nav>
        <a className={styles.briefLink} href="#brief">Start a brief <ArrowDownRight size={15} aria-hidden="true" /></a>
      </header>
      <main>
        <StudioRelay />
        <div className={styles.opening}>
          <div className={styles.intro}>
            <h1>Websites <br />&amp; motion.</h1>
            <p>Practice websites, product explainers and a few experiments with light and motion. This is the design side of my work.</p>
          </div>
          <div className={styles.lightTable}><WorkAtmosphere /></div>
        </div>
        <WorkExhibition />
        <section className={styles.handoff} id="brief" aria-labelledby="handoff-title">
          <div className={styles.handoffInner}>
            <BriefDock />
            <h2 id="handoff-title">What would you like to make?</h2>
            <p>For websites, motion graphics and campaigns, I work with nCare Studio. Tell us who you’re trying to reach and what you want them to come away with.</p>
            <a href="https://ncaremd.com/studio#brief">Start a brief with nCare Studio <ArrowUpRight size={19} aria-hidden="true" /></a>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <a href="/#websites-motion"><ArrowLeft size={15} aria-hidden="true" /> Back to Sharath’s story</a>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
