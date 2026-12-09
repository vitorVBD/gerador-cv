import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ProfileDraft, ResumeData } from "@/lib/schemas";
import { normalizeExternalUrl } from "@/lib/storage";

Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10.5,
    lineHeight: 1.4,
    color: "#1c1917",
    backgroundColor: "#ffffff",
    paddingTop: 36,
    paddingBottom: 42,
    paddingHorizontal: 40,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    marginBottom: 2,
  },
  headline: {
    fontSize: 12,
    color: "#134e4a",
    marginBottom: 6,
  },
  contacts: {
    fontSize: 9.5,
    color: "#44403c",
  },
  link: {
    color: "#134e4a",
    textDecoration: "none",
  },
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    borderBottomWidth: 1,
    borderBottomColor: "#d6d3d1",
    paddingBottom: 3,
    marginBottom: 6,
  },
  summary: {
    fontSize: 10.5,
  },
  experience: {
    marginBottom: 8,
  },
  roleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  role: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    flexGrow: 1,
  },
  period: {
    fontSize: 9.5,
    color: "#44403c",
  },
  meta: {
    fontSize: 10,
    color: "#44403c",
    marginBottom: 2,
  },
  bullet: {
    marginLeft: 8,
    marginTop: 1,
  },
  skillLine: {
    marginBottom: 2,
  },
  label: {
    fontFamily: "Helvetica-Bold",
  },
  education: {
    marginBottom: 4,
  },
});

type ResumePdfDocumentProps = {
  profile: ProfileDraft;
  resume: ResumeData;
};

type PdfContact = {
  label: string;
  href?: string;
};

function contactsFor(profile: ProfileDraft): PdfContact[] {
  const items: PdfContact[] = [];
  const email = profile.email.trim();
  const phone = profile.phone.trim();
  const linkedin = normalizeExternalUrl(profile.linkedinUrl);
  const github = normalizeExternalUrl(profile.githubUrl);
  const portfolio = normalizeExternalUrl(profile.portfolioUrl);

  if (email) items.push({ label: email, href: `mailto:${email}` });
  if (phone) items.push({ label: phone });
  if (linkedin) items.push({ label: "LinkedIn", href: linkedin });
  if (github) items.push({ label: "GitHub", href: github });
  if (portfolio) items.push({ label: "Portfólio", href: portfolio });
  if (profile.location.trim()) items.push({ label: profile.location.trim() });
  return items;
}

export function ResumePdfDocument({ profile, resume }: ResumePdfDocumentProps) {
  const contacts = contactsFor(profile);
  const hasSkills = resume.hardSkills.length > 0 || resume.softSkills.length > 0;

  return (
    <Document
      title={profile.fullName.trim() || "Currículo"}
      author={profile.fullName.trim() || undefined}
      subject={resume.headline}
      language="pt-BR"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{profile.fullName.trim() || "Seu nome"}</Text>
        <Text style={styles.headline}>{resume.headline}</Text>
        {contacts.length > 0 ? (
          <Text style={styles.contacts}>
            {contacts.map((contact, index) => (
              <Text key={`${contact.label}-${index}`}>
                {index > 0 ? "  ·  " : ""}
                {contact.href ? (
                  <Link src={contact.href} style={styles.link}>
                    {contact.label}
                  </Link>
                ) : (
                  contact.label
                )}
              </Text>
            ))}
          </Text>
        ) : null}

        {resume.summary.trim() ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resumo profissional</Text>
            <Text style={styles.summary}>{resume.summary}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Experiência profissional</Text>
          {resume.experiences.length === 0 ? (
            <Text>Nenhuma experiência encontrada no currículo base.</Text>
          ) : (
            resume.experiences.map((experience, index) => (
              <View key={`${experience.company}-${index}`} style={styles.experience} wrap={false}>
                <View style={styles.roleRow}>
                  <Text style={styles.role}>{experience.role}</Text>
                  <Text style={styles.period}>{experience.period}</Text>
                </View>
                <Text style={styles.meta}>
                  {[experience.company, experience.location].filter(Boolean).join(" · ")}
                </Text>
                {experience.bullets.map((bullet, bulletIndex) => (
                  <Text key={`${index}-${bulletIndex}`} style={styles.bullet}>
                    • {bullet}
                  </Text>
                ))}
              </View>
            ))
          )}
        </View>

        {hasSkills ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Habilidades</Text>
            {resume.hardSkills.length > 0 ? (
              <Text style={styles.skillLine}>
                <Text style={styles.label}>Técnicas: </Text>
                {resume.hardSkills.join(", ")}
              </Text>
            ) : null}
            {resume.softSkills.length > 0 ? (
              <Text style={styles.skillLine}>
                <Text style={styles.label}>Comportamentais: </Text>
                {resume.softSkills.join(", ")}
              </Text>
            ) : null}
          </View>
        ) : null}

        {resume.education.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Formação</Text>
            {resume.education.map((item, index) => (
              <View key={`${item.institution}-${index}`} style={styles.education} wrap={false}>
                <Text style={styles.role}>{item.degree}</Text>
                <Text style={styles.meta}>{[item.institution, item.period].filter(Boolean).join(" · ")}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {resume.certifications.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Certificações</Text>
            {resume.certifications.map((item, index) => (
              <Text key={`${item}-${index}`} style={styles.bullet}>
                • {item}
              </Text>
            ))}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
