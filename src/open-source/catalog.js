// Context the GitHub snapshot does not carry: what each project is, which field it belongs to,
// cross-project links, and short stories (problem, change, impact) for the projects with the most
// merged work. The stories paraphrase the merged pull request titles and make no measured claims.
// A repository missing here still appears on /open-source/, filed under "Web, identity & data"
// with no description, so a refreshed snapshot never breaks the page.

export const DOMAINS = [
  { id: "infra", label: "Cloud & Kubernetes" },
  { id: "agents", label: "AI agents & LLM tooling" },
  { id: "science", label: "Scientific computing" },
  { id: "systems", label: "Linux, desktop & UI" },
  { id: "apps", label: "Web, identity & data" },
];

// repo → [domain, one-line description]
export const REPOS = {
  "mezmo/aura": ["agents", "Mezmo's production SRE agent platform."],
  "mezmo/rig": ["agents", "Rust library for building LLM applications."],
  "intuit/stunt-double": ["agents", "Mocks for testing LangGraph agents and their tools."],
  "intuit/infigraph": ["agents", "Code intelligence graph for agents, in Rust."],
  "The-PR-Agent/pr-agent": ["agents", "The original open source AI pull request reviewer."],
  "EthanHenrickson/math-mcp": ["agents", "Math and statistics tools for LLMs over MCP."],
  "OSSAfrica/skillguard": ["agents", "Static checks for agent skill files."],
  "hushh-labs/hushh-research": ["agents", "Research code for personal AI agents."],
  "ggml-org/llama.cpp": ["agents", "LLM inference in C/C++."],
  "tonl-dev/tonl": ["agents", "A token-efficient data notation for LLM prompts."],

  "numaproj/numaflow": ["infra", "Kubernetes-native platform for parallel stream processing."],
  "numaproj/numaflow-rs": ["infra", "Rust SDK for Numaflow user-defined functions."],
  "numaproj/numaflow-python": ["infra", "Python SDK for Numaflow user-defined functions."],
  "kiali/kiali": ["infra", "Observability console for the Istio service mesh."],
  "NVIDIA/nodewright": ["infra", "Kubernetes operator for rolling node configuration."],
  "dsx-ai-factory/nvkr": ["infra", "NVIDIA Kubernetes recipes for node images and components."],
  "dsx-ai-factory/nvke": ["infra", "Node agent and controller for NVIDIA Kubernetes clusters."],
  "dsx-ai-factory/workload-map": ["infra", "kli: a CLI for mapping workload definitions."],
  "dsx-ai-factory/infra-controller": ["infra", "Bare-metal provisioning controller."],
  "redhat-developer/mapt": ["infra", "Red Hat's multi-architecture provisioning tool."],
  "redhat-developer/gitops-operator": ["infra", "OpenShift GitOps operator built on Argo CD."],
  "kubev2v/forklift": ["infra", "Migrates virtual machines from VMware, OpenStack and others to KubeVirt."],
  "kubescape/kubescape": ["infra", "Kubernetes security scanner."],
  "kroxylicious/kroxylicious": ["infra", "A pluggable proxy for Apache Kafka."],
  "podman-desktop/podman-desktop": ["infra", "Desktop app for containers and Kubernetes."],
  "cockpit-project/cockpit-podman": ["infra", "Cockpit's interface for Podman containers."],
  "apache/airflow": ["infra", "Platform to author, schedule and monitor workflows."],
  "eclipse-vertx/vert.x": ["infra", "Reactive toolkit for the JVM."],
  "eclipse-vertx/vertx-grpc": ["infra", "gRPC for Vert.x."],

  "scipy/scipy": ["science", "Fundamental algorithms for scientific computing in Python."],
  "statsmodels/statsmodels": ["science", "Statistical modelling and econometrics in Python."],
  "lmcinnes/umap": ["science", "Uniform Manifold Approximation and Projection."],
  "Nixtla/neuralforecast": ["science", "Neural forecasting models."],
  "Nixtla/statsforecast": ["science", "Fast statistical forecasting models."],
  "Nixtla/utilsforecast": ["science", "Shared utilities for Nixtla's forecasting libraries."],
  "google-research/timesfm": ["science", "Google's time series foundation model."],
  "pymc-devs/pytensor": ["science", "Graph library behind PyMC."],
  "arviz-devs/arviz-stats": ["science", "Statistical diagnostics for Bayesian models."],
  "bambinos/bambi": ["science", "Bayesian model building on PyMC."],
  "optiland/optiland": ["science", "Optical design and analysis in Python."],
  "neo4j/graph-data-science": ["science", "Graph algorithms and ML for Neo4j."],
  "opensearch-project/opensearch-py-ml": ["science", "Machine learning for OpenSearch in Python."],
  "fsspec/filesystem_spec": ["science", "A unified filesystem interface for Python data tools."],

  "cockpit-project/cockpit": ["systems", "A web interface for Linux servers."],
  "PackageKit/PackageKit": ["systems", "Package management abstraction for Linux."],
  "FrostyX/tracer": ["systems", "Finds processes running outdated code after updates."],
  "zellij-org/zellij": ["systems", "A terminal workspace."],
  "emilk/egui": ["systems", "An immediate-mode GUI library for Rust."],
  "anefzaoui/misterdownloadmanager": ["systems", "A clean-room download manager in Rust."],
  "Seagey/couch-tv": ["systems", "Your own Google TV home screen and phone remote."],
  "yalongwastaken/git-koi": ["systems", "A koi pond grown from your Git history."],
  "ansible/ansible-lint": ["systems", "Best-practice checks for Ansible content."],
  "ansible/molecule": ["systems", "Testing framework for Ansible roles."],
  "ansible/vscode-ansible": ["systems", "Ansible support for VS Code."],

  "keycloak/keycloak": ["apps", "Open source identity and access management."],
  "we-promise/sure": ["apps", "Self-hosted personal finance."],
  "ustaxes/UsTaxes": ["apps", "Free, open source US tax filing."],
  "grafana/grafana-infinity-datasource": ["apps", "Grafana data source for JSON, CSV, XML and GraphQL."],
  "larastan/larastan": ["apps", "PHPStan extension for Laravel."],
  "splunk/security_content": ["apps", "Splunk's detection rules."],
  "CiscoTestAutomation/genieparser": ["apps", "Parsers for network device output."],
  "open-macaron/macaron": ["apps", "An open source tycoon game."],
  "emmabostian/developer-portfolios": ["apps", "A list of developer portfolios."],
  "aschiff98/triangle-startups-community": ["apps", "Community tools for Triangle startups."],
};

// Work that crosses repositories. Drawn as a connection in every concept.
export const LINKS = [
  { source: "EthanHenrickson/math-mcp", target: "mezmo/aura", note: "Fixed math-mcp upstream, then moved Aura's example to the fixed release." },
  { source: "PackageKit/PackageKit", target: "cockpit-project/cockpit", note: "Made dnf5 honour cancelling, then kept Cockpit's Cancel button while cancelling is allowed." },
  { source: "numaproj/numaflow", target: "numaproj/numaflow-rs", note: "Engine fixes paired with SDK examples on the current API." },
];

// Draft stories. `lead` is the pull request number shown as the headline contribution.
export const STORIES = {
  "mezmo/aura": {
    lead: 868,
    problem: "When an agent run went wrong, the orchestrator could lose the answer it already had: a blank retry, a hard error or a missing task context threw earlier output away.",
    change: "A run of orchestration fixes keeps the first good answer, stops cleanly on an exhausted provider quota and gates native tools behind the configuration that should control them.",
    impact: "Agent runs now fail predictably and keep the work they have done, which is what an on-call engineer needs from an SRE agent.",
  },
  "redhat-developer/mapt": {
    lead: 958,
    problem: "Machines provisioned on IBM Cloud locked users out of SSH once their password aged, and several cloud paths ran without a usable context.",
    change: "Disabled password aging, passed contexts through serverless and spot paths, and made CI runners start from the target's platform, a just-in-time config and quoted Windows tokens.",
    impact: "Provisioned machines stay reachable, and GitHub, GitLab and Windows runners come up on the first try.",
  },
  "dsx-ai-factory/nvkr": {
    lead: 481,
    problem: "Operators could not inspect one component or compare two releases without reading raw inventories.",
    change: "Added catalog show, run list, release diff and release filters to the CLI, plus an architecture decision record for the Definition cutover.",
    impact: "Release questions that used to need a spreadsheet are one command.",
  },
  "numaproj/numaflow": {
    lead: 3759,
    problem: "A JetStream ISB Service could be scaled down under a running pipeline, and a MonoVertex accepted a minimum scale above its maximum.",
    change: "Blocked the unsafe scale-down, validated scale bounds, logged oversized payloads and exposed per-edge watermarks as a daemon metric.",
    impact: "Two ways to break a streaming pipeline are now rejected up front, and stuck edges are visible in metrics.",
  },
  "emilk/egui": {
    lead: 9034,
    problem: "Layout edge cases: the first frame ignored a preset zoom, title bar icons grew windows and wrapped rows indented twice. Screenshots on wgpu were slow.",
    change: "Six focused fixes in layout and rendering, including reading screenshots back from a CPU-cached buffer.",
    impact: "Interfaces built on egui lay out correctly from the first frame, and screenshot tests run faster.",
  },
  "intuit/stunt-double": {
    lead: 95,
    problem: "Tests for LangGraph agents were not reproducible, and mocks could not return the message types real tools return.",
    change: "Added a fixed clock and seed for placeholder values, let mocks return ToolMessage or Command, and raise configured errors.",
    impact: "Agent tests give the same result on every run and can cover failure paths.",
  },
  "cockpit-project/cockpit": {
    lead: 23897,
    problem: "The terminal scrollbar and text selection were invisible in some themes, and the logs page kept querying the journal after you left it.",
    change: "Restored the scrollbar, made selection visible in every theme, stopped journal queries on navigation and cleared two console warnings.",
    impact: "The server terminal is usable again for keyboard and low-vision users, and the logs page stops doing work nobody sees.",
  },
  "kiali/kiali": {
    lead: 10514,
    problem: "Kubernetes cache reads could hang without limit, and a cluster cache could be torn down on a transient permission error.",
    change: "Bounded cache reads with a timeout, confirmed revoked access before teardown, and gave the assistant's metrics tool a time range.",
    impact: "The service mesh console degrades gracefully instead of hanging when the API server is slow.",
  },
  "NVIDIA/nodewright": {
    lead: 1048,
    problem: "A version bump could interrupt more nodes than the budget allowed, and stale drain blockers stopped rollouts.",
    change: "Kept version bumps within the interruption budget, replaced stale blockers, synced the webhook Secret name and added a CLI reset.",
    impact: "Node rollouts respect their safety limits and recover from stuck state without hand edits.",
  },
  "scipy/scipy": {
    lead: 26812,
    problem: "The Rice distribution underflowed in its right tail, and lsq_linear kept backtracking after its step had vanished.",
    change: "Added survival and inverse survival functions for Rice, and stopped trf backtracking once the step reaches zero.",
    impact: "Tail probabilities are accurate where they used to round to zero.",
  },
  "keycloak/keycloak": {
    lead: 54780,
    problem: "Screen reader users heard unnamed checkboxes and an unnamed options toggle in the Account Console.",
    change: "Gave each control an accessible name.",
    impact: "The Account Console can be navigated by screen reader.",
  },
  "EthanHenrickson/math-mcp": {
    lead: 9,
    problem: "The median tool sorted numbers as strings, and division by zero returned a value instead of an error.",
    change: "Sorted numerically and reported division by zero as an error.",
    impact: "Agents calling the server get correct answers, and Aura's example picked up the fix the same day.",
  },
  "apache/airflow": {
    lead: 77853,
    problem: "On Python 3.14 the Airflow CLI printed an argparse deprecation warning on every command.",
    change: "Stopped the warning at its source and documented a related asymmetry in the logging code.",
    impact: "Clean CLI output on the newest Python.",
  },
  "PackageKit/PackageKit": {
    lead: 1035,
    problem: "Cancelling a dnf5 transaction did nothing.",
    change: "Made the dnf5 backend honour cancellation, on main and the stable branch.",
    impact: "Cancel means cancel in every desktop and web updater built on PackageKit.",
  },
};
