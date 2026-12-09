import type { ReactNode } from "react";
import type { ProfileDraft, ResumeData } from "@/lib/schemas";
import { normalizeExternalUrl } from "@/lib/storage";

type ResumePreviewProps = {
  profile: ProfileDraft;
  resume: ResumeData;
};

type ContactLink = {
  label: string;
  href: string;
};

function contactLinks(profile: ProfileDraft): ContactLink[] {
  const links: ContactLink[] = [];
  const email = profile.email.trim();
  const phone = profile.phone.trim();
  const linkedin = normalizeExternalUrl(profile.linkedinUrl);
  const github = normalizeExternalUrl(profile.githubUrl);
  const portfolio = normalizeExternalUrl(profile.portfolioUrl);

  if (email) links.push({ label: email, href: `mailto:${email}` });
  if (phone) links.push({ label: phone, href: `tel:${phone.replace(/[^\d+]/g, "")}` });
  if (linkedin) links.push({ label: "LinkedIn", href: linkedin });
  if (github) links.push({ label: "GitHub", href: github });
  if (portfolio) links.push({ label: "Portfólio", href: portfolio });
  if (profile.location.trim()) links.push({ label: profile.location.trim(), href: "" });

  return links;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="border-b border-stone-300 pb-1 text-[11px] font-bold tracking-[0.14em] text-stone-800 uppercase">
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function ResumePreview({ profile, resume }: ResumePreviewProps) {
  const links = contactLinks(profile);
  const hasSkills = resume.hardSkills.length > 0 || resume.softSkills.length > 0;

  return (
    <article className="mx-auto min-h-[297mm] w-full max-w-[210mm] bg-white px-8 py-10 text-stone-900 shadow-[0_24px_60px_-32px_rgba(28,25,23,0.55)] sm:px-12">
      <header>
        <h2 className="text-[28px] leading-tight font-semibold tracking-tight">
          {profile.fullName.trim() || "Seu nome"}
        </h2>
        <p className="mt-1 text-[15px] font-medium text-teal-900">{resume.headline}</p>
        {links.length > 0 ? (
          <p className="mt-3 text-[12.5px] leading-6 text-stone-600">
            {links.map((link, index) => (
              <span key={`${link.label}-${index}`}>
                {index > 0 ? <span className="px-1.5 text-stone-300">·</span> : null}
                {link.href ? (
                  <a
                    href={link.href}
                    className="cursor-pointer text-teal-900 underline-offset-2 hover:underline"
                    {...(link.href.startsWith("http")
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                  >
                    {link.label}
                  </a>
                ) : (
                  link.label
                )}
              </span>
            ))}
          </p>
        ) : null}
      </header>

      {resume.summary.trim() ? (
        <Section title="Resumo profissional">
          <p className="text-[13.5px] leading-6 whitespace-pre-wrap text-stone-800">{resume.summary}</p>
        </Section>
      ) : null}

      <Section title="Experiência profissional">
        {resume.experiences.length === 0 ? (
          <p className="text-sm text-stone-500">Nenhuma experiência encontrada no currículo base.</p>
        ) : (
          <div className="space-y-4">
            {resume.experiences.map((experience, index) => (
              <div key={`${experience.company}-${experience.role}-${index}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[14px] font-semibold">{experience.role}</p>
                  <p className="text-[12px] text-stone-500">{experience.period}</p>
                </div>
                <p className="text-[12.5px] text-stone-600">
                  {[experience.company, experience.location].filter(Boolean).join(" · ")}
                </p>
                {experience.bullets.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-5 text-stone-800">
                    {experience.bullets.map((bullet, bulletIndex) => (
                      <li key={`${index}-${bulletIndex}`}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Section>

      {hasSkills ? (
        <Section title="Habilidades">
          {resume.hardSkills.length > 0 ? (
            <p className="text-[13px] leading-6 text-stone-800">
              <span className="font-semibold">Técnicas: </span>
              {resume.hardSkills.join(", ")}
            </p>
          ) : null}
          {resume.softSkills.length > 0 ? (
            <p className="mt-1 text-[13px] leading-6 text-stone-800">
              <span className="font-semibold">Comportamentais: </span>
              {resume.softSkills.join(", ")}
            </p>
          ) : null}
        </Section>
      ) : null}

      {resume.education.length > 0 ? (
        <Section title="Formação">
          <div className="space-y-2">
            {resume.education.map((item, index) => (
              <div key={`${item.institution}-${index}`}>
                <p className="text-[13.5px] font-semibold">{item.degree}</p>
                <p className="text-[12.5px] text-stone-600">
                  {[item.institution, item.period].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {resume.certifications.length > 0 ? (
        <Section title="Certificações">
          <ul className="list-disc space-y-1 pl-4 text-[13px] leading-5 text-stone-800">
            {resume.certifications.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        </Section>
      ) : null}
    </article>
  );
}
