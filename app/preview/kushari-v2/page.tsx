// Preview of the previous Kushari case study (V2), at /preview/kushari-v2. Not linked anywhere.
import { caseStudies } from "../../data/caseStudies";
import KushariCaseStudyV2 from "../../components/KushariCaseStudyV2";

export default function KushariV2Preview() {
    const cs = caseStudies.find(c => c.id === "kushari")!;
    return (
        <main className="min-h-screen bg-[#0A0A0A]">
            <KushariCaseStudyV2 data={cs} />
        </main>
    );
}
