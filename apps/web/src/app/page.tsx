import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeIcon, MicIcon, SparklesIcon } from "@/components/ui/icons";

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl space-y-12 py-12">
      <section className="space-y-5 text-center">
        <span className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-fg-muted">
          AI Coding Practice &amp; Interview Platform
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
          Practice coding interviews with clarity and real execution
        </h1>
        <p className="mx-auto max-w-2xl text-base text-fg-muted sm:text-lg">
          Solve curated problems in a sandboxed IDE, get structured AI code reviews, and run
          adaptive mock interviews tailored to your resume.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <ButtonLink href="/register">Create free account</ButtonLink>
          <ButtonLink href="/login" variant="secondary">
            Sign in
          </ButtonLink>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-active-nav text-accent">
            <CodeIcon className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold text-fg">Sandboxed Code Execution</h2>
          <p className="text-xs leading-relaxed text-fg-muted">
            Write and test Python, JavaScript, Java, C++, and C solutions against sample and hidden
            test cases.
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-active-nav text-accent">
            <SparklesIcon className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold text-fg">Automated AI Code Reviews</h2>
          <p className="text-xs leading-relaxed text-fg-muted">
            Receive time/space complexity estimates, bug warnings, and maintainability feedback
            grounded in real verdicts.
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-active-nav text-accent">
            <MicIcon className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold text-fg">Adaptive Mock Interviews</h2>
          <p className="text-xs leading-relaxed text-fg-muted">
            Practice topic or resume-based interviews with adaptive follow-up questions and detailed
            scoring reports.
          </p>
        </Card>
      </section>
    </div>
  );
}
