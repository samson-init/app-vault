import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Check,
  Command,
  Database,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Shield,
  Users,
  WandSparkles,
} from 'lucide-react'
import AppearanceSelect from '../../components/shared/AppearanceSelect'
import type { Appearance } from '../../features/shared/useAppearance'

interface PublicLandingProps {
  onLogin: () => void
  onRegister: () => void
  appearance: Appearance
  onAppearanceChange: (appearance: Appearance) => void
}

const available = [
  'AES-256 encrypted vaults',
  'Development, staging and production environments',
  '.env import and export',
  'Password and key generation',
  'Production reveal and copy guardrails',
  'Quick search across projects',
]

const roadmap = [
  { title: 'Team sharing', detail: 'Invite teammates and share selected environments with scoped access.' },
  { title: 'Two-factor security', detail: 'Add authenticator-app verification and recovery codes.' },
  { title: 'Audit history', detail: 'Review secret access, edits and rotations across your workspace.' },
  { title: 'CLI workflow', detail: 'Pull selected environment variables into local development.' },
]

const securityCoverage = [
  {
    title: 'Competitor / industrial espionage',
    detail: 'Planned safeguards to help detect and limit unauthorized acquisition of sensitive project secrets.',
    icon: <Shield size={17} />,
  },
  {
    title: 'Privilege misuse / orphaned accounts',
    detail: 'Planned access reviews and revocation workflows for excessive privileges and stale accounts.',
    icon: <KeyRound size={17} />,
  },
  {
    title: 'Malicious insider (former employee)',
    detail: 'Planned audit trails and offboarding controls to reduce exposure when team access changes.',
    icon: <Users size={17} />,
  },
]

const publicSiteClass = `
  public-site min-h-screen overflow-hidden bg-[var(--page-bg)] text-[var(--text-primary)]
  light:[&_*]:!text-[#344255]
  light:[&_:is(h1,h2,h3,strong,.brand)]:!text-[#202b39]
  light:[&_:is(.brand-dot,.hero-copy_h1>span,.section-heading_h2>span,.security-panel_h2>span,.public-cta_h2>span,.public-eyebrow,.hero-kicker,.demo-encrypted,.demo-stat-secure,.feature-live,.security-list_svg,.storage-card_li_svg,.available-list_li_svg,.environment-chip.dev)]:!text-[#176b48]
  light:[&_.environment-chip.stage]:!text-[#8a5b11]
  light:[&_.environment-chip.prod]:!text-[#a32932]
  light:[&_.feature-live]:!border-[#d2e5d8]
  light:[&_.feature-live]:!bg-[#edf6ef]
  light:[&_.button-primary]:!text-white
  light:[&_.button-primary_*]:!text-white
  light:[&_.coming-chip]:!border-[#e0d9ed]
  light:[&_.coming-chip]:!bg-[#f6f2fb]
  light:[&_.coming-chip]:!text-[#6848a1]
  light:[&_.hero-kicker]:!border-[#d2e5d8]
  light:[&_.hero-kicker]:!bg-[#edf6ef]
  light:[&_:is(.demo-window,.demo-titlebar,.demo-sidebar,.demo-secret,.demo-terminal,.hero-float-card,.feature-card,.persona-row,.code-snippet,.habit-pills_span,.storage-card,.security-panel,.coverage-card,.roadmap-card,.available-list,.public-cta)]:!border-[#dce4df]
  light:[&_:is(.demo-window,.demo-titlebar,.demo-sidebar,.demo-secret,.demo-terminal,.hero-float-card,.feature-card,.persona-row,.code-snippet,.habit-pills_span,.storage-card,.security-panel,.coverage-card,.roadmap-card,.available-list,.public-cta)]:!bg-white
  light:[&_:is(.demo-window,.demo-titlebar,.demo-sidebar,.demo-secret,.demo-terminal,.hero-float-card,.feature-card,.persona-row,.code-snippet,.habit-pills_span,.storage-card,.security-panel,.coverage-card,.roadmap-card,.available-list,.public-cta)]:!bg-none
  light:[&_:is(.demo-window,.demo-titlebar,.demo-sidebar,.demo-secret,.demo-terminal,.hero-float-card,.feature-card,.persona-row,.code-snippet,.habit-pills_span,.storage-card,.security-panel,.coverage-card,.roadmap-card,.available-list,.public-cta)]:shadow-[0_8px_26px_#1a30200d]
  light:[&_:is(.demo-titlebar,.demo-sidebar,.demo-terminal,.code-snippet,.public-cta)]:!bg-[#f2f5f3]
  light:[&_:is(.demo-tabs,.storage-card_ul)]:!border-[#dce4df]
  light:[&_:is(.demo-sidebar-line,.demo-sidebar-rule)]:!bg-[#d7dfda]
  light:[&_:is(.demo-sidebar-line.active,.demo-tabs>span.selected)]:!text-[#176b48]
  light:[&_:is(.feature-icon,.storage-icon,.demo-logo,.demo-secret-icon,.security-shield,.security-node)]:!border-[#d4e5d9]
  light:[&_:is(.feature-icon,.storage-icon,.demo-logo,.demo-secret-icon,.security-shield,.security-node)]:!bg-[#edf6ef]
  light:[&_:is(.feature-icon,.storage-icon,.demo-logo,.demo-secret-icon,.security-shield,.security-node)]:!text-[#176b48]
  light:[&_:is(.feature-icon,.storage-icon,.demo-logo,.demo-secret-icon,.security-shield,.security-node)]:shadow-none
  light:[&_:is(.hero-glow-green,.hero-glow-purple)]:opacity-[0.035]
  light:[&_.public-footer]:!border-[#dce4df]
  light:[&_.public-footer_button:hover]:!text-[#176b48]
  light:[&_.public-nav_a:hover]:!text-[#176b48]
  light:[&_.hero-secondary:hover]:!text-[#176b48]
`

const brandClass =
  'inline-flex items-center gap-2.5 font-[Manrope,_DM_Sans,_sans-serif] text-[19px] font-extrabold tracking-[-1px] text-[var(--text-primary)] no-underline max-[720px]:text-base'
const brandMarkClass =
  'grid size-[31px] place-items-center rounded-[9px] border border-[var(--stroke)] bg-[var(--surface-subtle)] text-[var(--primary)] max-[720px]:size-7'
const buttonClass =
  'inline-flex min-h-[34px] items-center justify-center gap-[7px] rounded-[7px] border px-3 text-[10px] font-semibold whitespace-nowrap transition-transform active:translate-y-px'
const primaryButtonClass =
  'border-[var(--primary)] bg-[var(--primary)] text-[var(--page-bg)] shadow-sm transition-opacity hover:opacity-90'
const quietButtonClass =
  'border-[var(--stroke)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
const environmentChipClass =
  'inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--stroke)] bg-[var(--surface-subtle)] px-[7px] py-[5px] text-[8px]'

export default function PublicLanding({
  onLogin,
  onRegister,
  appearance,
  onAppearanceChange,
}: PublicLandingProps) {
  const reduceMotion = useReducedMotion()
  const reveal = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.18 },
        transition: { duration: 0.55, ease: 'easeOut' as const },
      }

  return (
    <main className={publicSiteClass}>
      <header className="public-header [position:absolute] [z-index:4] [top:0] [right:0] [left:0] [width:min(100%_-_64px,_1180px)] [height:75px] [display:flex] [align-items:center] [justify-content:space-between] [margin:auto] max-[720px]:[width:calc(100%_-_30px)] max-[720px]:[height:62px]">
        <a className={`brand public-brand ${brandClass}`} href="/" aria-label="DevVault home">
          <span className={`brand-mark ${brandMarkClass}`}><img className='block size-full rounded-[inherit] object-cover' src="/app-icon.svg" alt="" /></span>
          <span>devvault<span className="brand-dot text-[var(--primary)]">.</span></span>
        </a>
        <nav className="public-nav [display:flex] [align-items:center] [gap:29px] [margin-left:35px] [&_a]:[color:#9098a5] [&_a]:[font-size:10px] [&_a]:[text-decoration:none] [&_a]:[transition:color_.15s] [&_a:hover]:[color:#dce5df] max-[720px]:[display:none]" aria-label="Public navigation">
          <a href="#features">Features</a>
          <a href="#storage">Storage</a>
          <a href="#coverage">Protection</a>
          <a href="#roadmap">Roadmap</a>
        </nav>
        <div className="public-header-actions [display:flex] [align-items:center] [gap:7px] [&_.button]:[min-height:32px] max-[720px]:[gap:3px] max-[720px]:[&_.button]:[min-height:31px] max-[720px]:[&_.button]:[padding:0_8px] max-[720px]:[&_.button]:[font-size:9px] max-[720px]:[&_.button-primary]:[gap:4px] max-[720px]:[&_.button-primary_svg]:[width:13px] max-[390px]:[&_.button-quiet]:[display:none]">
          <AppearanceSelect
            appearance={appearance}
            onChange={onAppearanceChange}
            compact
          />
          <button type="button" className={`button button-quiet ${buttonClass} ${quietButtonClass}`} onClick={onLogin}>Sign in</button>
          <button type="button" className={`button button-primary ${buttonClass} ${primaryButtonClass}`} onClick={onRegister}>Create account <ArrowRight size={15} /></button>
        </div>
      </header>

      <section className="public-hero [position:relative] [min-height:700px] [display:grid] [grid-template-columns:minmax(330px,_.85fr)_minmax(450px,_1.15fr)] [align-items:center] [gap:clamp(32px,_5vw,_78px)] [max-width:1230px] [margin:0_auto] [padding:120px_55px_85px] max-[950px]:[min-height:650px] max-[950px]:[grid-template-columns:minmax(280px,_.8fr)_minmax(370px,_1.2fr)] max-[950px]:[gap:28px] max-[950px]:[padding-right:33px] max-[950px]:[padding-left:33px] max-[720px]:[min-height:auto] max-[720px]:[display:flex] max-[720px]:[flex-direction:column] max-[720px]:[align-items:stretch] max-[720px]:[gap:46px] max-[720px]:[padding:125px_20px_68px]">
        <div className="hero-glow hero-glow-green [position:absolute] [width:420px] [height:320px] [border-radius:50%] [pointer-events:none] [filter:blur(115px)] [opacity:.14] [top:120px] [left:-150px] [background:#267c56]" />
        <div className="hero-glow hero-glow-purple [position:absolute] [width:420px] [height:320px] [border-radius:50%] [pointer-events:none] [filter:blur(115px)] [opacity:.14] [right:10px] [bottom:60px] [background:#554281] [opacity:.11]" />
        <motion.div
          className="hero-copy [position:relative] [z-index:1] [&_h1]:[margin:24px_0_16px] [&_h1]:[color:#eff0f4] [&_h1]:[font-family:Manrope,_'DM_Sans',_sans-serif] [&_h1]:[font-size:clamp(49px,_6vw,_76px)] [&_h1]:[font-weight:800] [&_h1]:[letter-spacing:-4px] [&_h1]:[line-height:.99] [&_h1_>_span]:[color:#9de0c0] [&_>_p]:[max-width:435px] [&_>_p]:[color:#9299a6] [&_>_p]:[font-size:13px] [&_>_p]:[line-height:1.8] max-[950px]:[&_h1]:[font-size:57px] max-[720px]:[&_h1]:[margin-top:19px] max-[720px]:[&_h1]:[font-size:clamp(52px,_13vw,_68px)] max-[720px]:[&_h1]:[letter-spacing:-3.2px] max-[720px]:[&_>_p]:[max-width:500px] max-[720px]:[&_>_p]:[font-size:11px] max-[390px]:[&_h1]:[font-size:51px]"
          initial={reduceMotion ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        >
          <span className="hero-kicker [display:inline-flex] [align-items:center] [gap:8px] [padding:7px_10px] [border:1px_solid_#293d32] [border-radius:999px] [color:#a4d5b2] [background:#151d18] [font-size:9px] [&_>_span]:[width:6px] [&_>_span]:[height:6px] [&_>_span]:[border-radius:50%] [&_>_span]:[background:#66d795] [&_>_span]:[box-shadow:0_0_10px_#66d79577]"><span /> Developer secrets, finally in one place</span>
          <h1>Ship code.<br /><span>Not secrets.</span></h1>
          <p>Keep API keys, test logins and environment variables organized, encrypted and ready when you need them. Built for the way developers actually work.</p>
          <div className="hero-actions [display:flex] [align-items:center] [gap:19px] [margin-top:23px] max-[390px]:[gap:11px]">
            <button type="button" className={`button button-primary hero-cta ${buttonClass} ${primaryButtonClass} min-h-[41px] px-4 text-[11px]`} onClick={onRegister}>Create your vault <ArrowRight size={16} /></button>
            <a className="hero-secondary [display:inline-flex] [align-items:center] [gap:6px] [color:#a9b0bd] [font-size:10px] [text-decoration:none] [&:hover]:[color:#b6eccb] max-[390px]:[font-size:9px]" href="#features">Explore the features <ArrowDownToLine size={14} /></a>
          </div>
          <div className="hero-reassurance [display:flex] [flex-wrap:wrap] [align-items:center] [gap:7px] [margin-top:29px] [color:#909b97] [font-size:9px] [&_svg]:[color:#8fcea7] max-[720px]:[row-gap:8px] max-[720px]:[margin-top:20px] max-[720px]:[font-size:8px]"><Shield size={15} /><span>Client-encrypted</span><span className="hero-separator [color:#505961]">·</span><span>Local, cloud or hybrid</span><span className="hero-separator [color:#505961]">·</span><span>Developer-first</span></div>
        </motion.div>

        <motion.div
          className="hero-visual [position:relative] [z-index:1] [perspective:1200px] max-[720px]:[width:min(100%,_560px)] max-[720px]:[margin:0_auto]"
          initial={reduceMotion ? false : { opacity: 0, y: 18, rotate: 1 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.75, delay: 0.13, ease: 'easeOut' }}
          aria-label="Illustration of the DevVault environment dashboard"
        >
          <div className="demo-window [overflow:hidden] [border:1px_solid_#303743] [border-radius:11px] [background:#11141b] [box-shadow:0_25px_85px_#0008,_0_0_0_8px_#ffffff03] [transform:rotateY(-5deg)_rotateX(2deg)] [transform-origin:center] max-[720px]:[transform:none] motion-reduce:[transform:none]">
            <div className="demo-titlebar [height:38px] [display:flex] [align-items:center] [justify-content:space-between] [padding:0_11px] [border-bottom:1px_solid_#282e39] [background:#151922]"><div className="demo-dots [display:flex] [gap:4px] [&_span]:[width:6px] [&_span]:[height:6px] [&_span]:[border-radius:50%] [&_span]:[background:#a06c6e] [&_span:nth-child(2)]:[background:#c29b5d] [&_span:nth-child(3)]:[background:#65a578]"><span /><span /><span /></div><div className="demo-window-title [color:#8d95a2] [font-family:var(--mono)] [font-size:8px] max-[390px]:[font-size:7px]">devvault / atlas-api</div><span className="demo-encrypted [display:inline-flex] [align-items:center] [gap:4px] [color:#90c9a0] [font-size:8px]"><LockKeyhole size={11} /> Encrypted</span></div>
            <div className="demo-body [display:flex] [min-height:350px] max-[720px]:[min-height:300px]">
              <div className="demo-sidebar [width:46px] [display:flex] [flex:0_0_46px] [flex-direction:column] [align-items:center] [gap:12px] [padding:12px_0] [border-right:1px_solid_#242a35] [background:#0f1218]"><span className="demo-logo [width:23px] [height:23px] [display:grid] [place-items:center] [margin-bottom:7px] [border:1px_solid_#315742] [border-radius:7px] [color:#a6e3bc] [background:#1b2b21]"><Fingerprint size={15} /></span><span className="demo-sidebar-line active [width:19px] [height:5px] [border-radius:999px] [background:#333a47] [&.active]:[background:#71be90] [&.active]:[box-shadow:0_0_8px_#71be9050] [&.short]:[width:13px]" /><span className="demo-sidebar-line [width:19px] [height:5px] [border-radius:999px] [background:#333a47] [&.active]:[background:#71be90] [&.active]:[box-shadow:0_0_8px_#71be9050] [&.short]:[width:13px]" /><span className="demo-sidebar-line short [width:19px] [height:5px] [border-radius:999px] [background:#333a47] [&.active]:[background:#71be90] [&.active]:[box-shadow:0_0_8px_#71be9050] [&.short]:[width:13px]" /><div className="demo-sidebar-rule [width:24px] [height:1px] [margin:5px_0_1px] [background:#292f3a]" /><span className="demo-sidebar-line [width:19px] [height:5px] [border-radius:999px] [background:#333a47] [&.active]:[background:#71be90] [&.active]:[box-shadow:0_0_8px_#71be9050] [&.short]:[width:13px]" /><span className="demo-sidebar-line short [width:19px] [height:5px] [border-radius:999px] [background:#333a47] [&.active]:[background:#71be90] [&.active]:[box-shadow:0_0_8px_#71be9050] [&.short]:[width:13px]" /></div>
              <div className="demo-content [min-width:0] [flex:1] [padding:19px_19px_15px] max-[720px]:[padding:15px_11px_11px] max-[390px]:[padding-right:8px] max-[390px]:[padding-left:8px]">
                <div className="demo-breadcrumb [color:#7d9785] [font-size:7px] [font-weight:700] [letter-spacing:.9px] [&_span]:[padding:0_4px] [&_span]:[color:#4bc493]">PROJECT VAULT <span>·</span> PERSONAL</div>
                <div className="demo-project-title [display:flex] [align-items:center] [justify-content:space-between] [margin-top:8px] [color:#e6e9ef] [font-family:Manrope,_sans-serif] [font-size:18px] [font-weight:700] [letter-spacing:-.5px]">Atlas API <span className="demo-share [display:inline-flex] [align-items:center] [gap:5px] [padding:5px_7px] [border:1px_solid_#343a47] [border-radius:5px] [color:#aeb5c0] [font-family:'DM_Sans',_sans-serif] [font-size:8px] [font-weight:500] [letter-spacing:0] max-[390px]:[font-size:7px]"><Users size={12} /> Share</span></div>
                <div className="demo-stats [display:flex] [flex-wrap:wrap] [gap:13px] [margin:16px_0_14px] [color:#87909e] [font-size:8px] [&_>_span]:[display:inline-flex] [&_>_span]:[align-items:center] [&_>_span]:[gap:5px] [&_strong]:[color:#d8dce4] [&_strong]:[font-family:var(--mono)] [&_strong]:[font-size:10px] max-[720px]:[gap:8px]"><span><strong>03</strong> Environments</span><span><strong>12</strong> Secrets</span><span className="demo-stat-secure [margin-left:auto] [color:#8acba0_!important] max-[720px]:[display:none_!important]"><Shield size={12} /> Encrypted locally</span></div>
                <div className="demo-tabs [display:flex] [align-items:center] [gap:4px] [overflow:hidden] [border-bottom:1px_solid_#2a303a] [&_>_span]:[min-height:32px] [&_>_span]:[display:inline-flex] [&_>_span]:[flex:0_0_auto] [&_>_span]:[align-items:center] [&_>_span]:[gap:5px] [&_>_span]:[padding:0_7px] [&_>_span]:[border-bottom:2px_solid_transparent] [&_>_span]:[color:#858d9a] [&_>_span]:[font-size:8px] [&_>_span.selected]:[border-color:#69d7a4] [&_>_span.selected]:[color:#dbe3df] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#5bc892] [&_span:nth-child(2)_i]:[background:#dfaa4c] [&_span:nth-child(3)_i]:[background:#e96875] [&_b]:[padding:2px_4px] [&_b]:[border-radius:3px] [&_b]:[color:#9bc7a8] [&_b]:[background:#203126] [&_b]:[font-family:var(--mono)] [&_b]:[font-size:7px] [&_b]:[font-weight:400] max-[720px]:[&_>_span]:[gap:4px] max-[720px]:[&_>_span]:[padding:0_4px] max-[720px]:[&_>_span]:[font-size:7px]"><span className="selected"><i /> Development <b>05</b></span><span><i /> Staging <b>04</b></span><span><i /> Production <b>03</b></span></div>
                <div className="demo-secret [min-width:0] [display:flex] [align-items:center] [gap:7px] [margin-top:8px] [padding:8px] [border:1px_solid_#292f39] [border-radius:6px] [background:#151922] [&_code]:[overflow:hidden] [&_code]:[color:#9da5b2] [&_code]:[font-family:var(--mono)] [&_code]:[font-size:7px] [&_code]:[text-overflow:ellipsis] [&_code]:[white-space:nowrap] max-[720px]:[gap:5px] max-[720px]:[padding:6px] max-[720px]:[&_code]:[max-width:83px] max-[720px]:[&_code]:[font-size:6px] max-[390px]:[&_code]:[max-width:58px]"><span className="demo-secret-icon [width:24px] [height:24px] [display:grid] [flex:0_0_24px] [place-items:center] [border:1px_solid_#34463a] [border-radius:6px] [color:#9cddb7] [background:#1b2921] [&.account]:[border-color:#3c3651] [&.account]:[color:#c5b0f5] [&.account]:[background:#262239]"><KeyRound size={13} /></span><span className="demo-secret-name [min-width:100px] [display:flex] [flex:1] [flex-direction:column] [gap:3px] [&_strong]:[overflow:hidden] [&_strong]:[color:#d8dce5] [&_strong]:[font-family:var(--mono)] [&_strong]:[font-size:8px] [&_strong]:[font-weight:500] [&_strong]:[text-overflow:ellipsis] [&_strong]:[white-space:nowrap] [&_small]:[color:#77808c] [&_small]:[font-size:7px] max-[720px]:[min-width:70px] max-[720px]:[&_strong]:[font-size:7px]"><strong>STRIPE_SECRET_KEY</strong><small>Environment variable</small></span><code>••••••••••••••••••••••</code><span className="demo-copy [padding:4px_5px] [border:1px_solid_#34483a] [border-radius:4px] [color:#9bd5ac] [background:#1a2820] [font-size:7px]">Copy</span></div>
                <div className="demo-secret [min-width:0] [display:flex] [align-items:center] [gap:7px] [margin-top:8px] [padding:8px] [border:1px_solid_#292f39] [border-radius:6px] [background:#151922] [&_code]:[overflow:hidden] [&_code]:[color:#9da5b2] [&_code]:[font-family:var(--mono)] [&_code]:[font-size:7px] [&_code]:[text-overflow:ellipsis] [&_code]:[white-space:nowrap] max-[720px]:[gap:5px] max-[720px]:[padding:6px] max-[720px]:[&_code]:[max-width:83px] max-[720px]:[&_code]:[font-size:6px] max-[390px]:[&_code]:[max-width:58px]"><span className="demo-secret-icon account [width:24px] [height:24px] [display:grid] [flex:0_0_24px] [place-items:center] [border:1px_solid_#34463a] [border-radius:6px] [color:#9cddb7] [background:#1b2921] [&.account]:[border-color:#3c3651] [&.account]:[color:#c5b0f5] [&.account]:[background:#262239]"><Users size={13} /></span><span className="demo-secret-name [min-width:100px] [display:flex] [flex:1] [flex-direction:column] [gap:3px] [&_strong]:[overflow:hidden] [&_strong]:[color:#d8dce5] [&_strong]:[font-family:var(--mono)] [&_strong]:[font-size:8px] [&_strong]:[font-weight:500] [&_strong]:[text-overflow:ellipsis] [&_strong]:[white-space:nowrap] [&_small]:[color:#77808c] [&_small]:[font-size:7px] max-[720px]:[min-width:70px] max-[720px]:[&_strong]:[font-size:7px]"><strong>Admin test user</strong><small>Test account</small></span><code>••••••••••••••••••••••</code><span className="demo-copy [padding:4px_5px] [border:1px_solid_#34483a] [border-radius:4px] [color:#9bd5ac] [background:#1a2820] [font-size:7px]">Copy</span></div>
                <div className="demo-terminal [display:flex] [align-items:center] [gap:6px] [margin-top:12px] [padding:8px] [border:1px_solid_#282e39] [border-radius:5px] [color:#a5bca9] [background:#0e1117] [font-size:7px] [&_kbd]:[min-width:21px] [&_kbd]:[padding:1px_3px] [&_kbd]:[font-size:7px]"><Command size={12} /><span>Quick search</span><kbd>⌘ K</kbd><span className="demo-terminal-hint [margin-left:auto] [color:#717a87]">Find any secret instantly</span></div>
              </div>
            </div>
          </div>
          <motion.div
            className="hero-float-card float-encryption [position:absolute] [z-index:2] [display:flex] [align-items:center] [gap:9px] [padding:9px_11px] [border:1px_solid_#343e3a] [border-radius:8px] [background:#171d1a] [box-shadow:0_12px_35px_#0007] [&_>_span:first-child]:[width:27px] [&_>_span:first-child]:[height:27px] [&_>_span:first-child]:[display:grid] [&_>_span:first-child]:[place-items:center] [&_>_span:first-child]:[border:1px_solid_#33543f] [&_>_span:first-child]:[border-radius:7px] [&_>_span:first-child]:[color:#a3e1b8] [&_>_span:first-child]:[background:#203529] [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:3px] [&_strong]:[color:#dce7de] [&_strong]:[font-size:8px] [&_strong]:[font-weight:600] [&_small]:[color:#8c988e] [&_small]:[font-size:7px] max-[390px]:[padding:7px_8px] max-[390px]:[&_strong]:[font-size:7px] [top:35px] [right:-25px] max-[950px]:[right:-8px] max-[720px]:[top:-25px] max-[720px]:[right:-5px] max-[390px]:[right:-3px]"
            animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          ><span><Shield size={15} /></span><div><strong>Encrypted before storage</strong><small>Your keys stay yours.</small></div><Check size={14} className="float-check [margin-left:3px] [color:#78d393]" /></motion.div>
          <motion.div
            className="hero-float-card float-env [position:absolute] [z-index:2] [display:flex] [align-items:center] [gap:9px] [padding:9px_11px] [border:1px_solid_#343e3a] [border-radius:8px] [background:#171d1a] [box-shadow:0_12px_35px_#0007] [&_>_span:first-child]:[width:27px] [&_>_span:first-child]:[height:27px] [&_>_span:first-child]:[display:grid] [&_>_span:first-child]:[place-items:center] [&_>_span:first-child]:[border:1px_solid_#33543f] [&_>_span:first-child]:[border-radius:7px] [&_>_span:first-child]:[color:#a3e1b8] [&_>_span:first-child]:[background:#203529] [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:3px] [&_strong]:[color:#dce7de] [&_strong]:[font-size:8px] [&_strong]:[font-weight:600] [&_small]:[color:#8c988e] [&_small]:[font-size:7px] max-[390px]:[padding:7px_8px] max-[390px]:[&_strong]:[font-size:7px] [bottom:22px] [left:-39px] max-[950px]:[left:-10px] max-[720px]:[bottom:-27px] max-[720px]:[left:-5px] max-[390px]:[left:-3px]"
            animate={reduceMotion ? undefined : { y: [0, 6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: .4 }}
          ><span className="float-env-dot [width:8px_!important] [height:8px_!important] [flex:0_0_8px] [border:0_!important] [border-radius:50%_!important] [background:#70d59c_!important] [box-shadow:0_0_10px_#70d59c66]" /><div><strong>3 environments</strong><small>Dev · Staging · Production</small></div></motion.div>
        </motion.div>
        <a className="hero-scroll [position:absolute] [bottom:24px] [left:50%] [display:flex] [align-items:center] [gap:9px] [color:#707987] [font-size:8px] [text-decoration:none] [transform:translateX(-50%)] [&_span]:[width:1px] [&_span]:[height:19px] [&_span]:[background:linear-gradient(#77c895,_transparent)] max-[720px]:[display:none]" href="#features">Scroll to explore <span /></a>
      </section>

      <section className="trust-strip [min-height:57px] [display:flex] [align-items:center] [justify-content:center] [gap:26px] [border-top:1px_solid_#1e242e] [border-bottom:1px_solid_#1e242e] [background:#10131a] [&_>_span]:[display:inline-flex] [&_>_span]:[align-items:center] [&_>_span]:[gap:7px] [&_>_span]:[color:#a1a8b4] [&_>_span]:[font-size:9px] [&_>_span_svg]:[color:#91c9a3] [&_>_i]:[width:1px] [&_>_i]:[height:17px] [&_>_i]:[background:#303641] max-[720px]:[min-height:51px] max-[720px]:[justify-content:flex-start] max-[720px]:[gap:13px] max-[720px]:[overflow-x:auto] max-[720px]:[padding:0_16px] max-[720px]:[scrollbar-width:none] max-[720px]:[&_>_span]:[flex:0_0_auto] max-[720px]:[&_>_span]:[font-size:8px] max-[720px]:[&_>_i]:[flex:0_0_1px]" aria-label="Product principles">
        <span><LockKeyhole size={15} /> Encrypted in your browser</span><i />
        <span><Database size={15} /> Storage you choose</span><i />
        <span><WandSparkles size={15} /> Made for daily dev work</span>
      </section>

      <section className="public-section feature-section [max-width:1120px] [margin:0_auto] [padding:100px_36px] max-[950px]:[padding-right:27px] max-[950px]:[padding-left:27px] max-[720px]:[padding:69px_17px]" id="features">
        <motion.div className="section-heading [&_h2_>_span]:[color:#9de0c0] [max-width:565px] [margin:0_auto_39px] [text-align:center] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [&_>_p]:[max-width:480px] [&_>_p]:[margin:0_auto] [&_>_p]:[color:#8b93a0] [&_>_p]:[font-size:11px] [&_>_p]:[line-height:1.75] max-[720px]:[margin-bottom:27px] max-[720px]:[&_h2]:[font-size:30px] max-[720px]:[&_h2]:[letter-spacing:-1.2px] max-[720px]:[&_>_p]:[font-size:10px]" {...reveal}>
          <span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">THE EVERYDAY TOOLKIT</span>
          <h2>Less hunting.<br /><span>More building.</span></h2>
          <p>Useful workflows for the moments that usually send you digging through old notes and chat messages.</p>
        </motion.div>
        <div className="feature-grid [display:grid] [grid-template-columns:1fr_1fr] [gap:11px] max-[720px]:[grid-template-columns:1fr] max-[720px]:[gap:8px]">
          <motion.article className="feature-card feature-card-large [min-height:220px] [padding:19px] [border:1px_solid_#292f39] [border-radius:10px] [background:radial-gradient(ellipse_at_2%_2%,_#17201c,_#13161e_57%)] [&_h3]:[margin:18px_0_6px] [&_h3]:[color:#e1e4eb] [&_h3]:[font-size:13px] [&_h3]:[font-weight:600] [&_>_p]:[max-width:475px] [&_>_p]:[margin:0] [&_>_p]:[color:#9098a5] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_h3]:[margin-top:14px] max-[720px]:[&_h3]:[font-size:12px] max-[720px]:[&_>_p]:[font-size:9px] [background:radial-gradient(ellipse_at_5%_0%,_#19241d,_#13161e_57%)]" {...reveal}>
            <div className="feature-card-top [display:flex] [align-items:center] [justify-content:space-between]"><span className="feature-icon green [width:35px] [height:35px] [display:grid] [place-items:center] [border:1px_solid_transparent] [border-radius:9px] [&.green]:[border-color:#345641] [&.green]:[color:#a4dfb8] [&.green]:[background:#1c2b21] [&.purple]:[border-color:#433958] [&.purple]:[color:#c4b1eb] [&.purple]:[background:#262136] [&.blue]:[border-color:#304558] [&.blue]:[color:#a1cce5] [&.blue]:[background:#1c2b37] [&.amber]:[border-color:#51432d] [&.amber]:[color:#dfc27e] [&.amber]:[background:#2a2419]"><KeyRound size={18} /></span><span className="feature-live [display:inline-flex] [align-items:center] [gap:5px] [padding:4px_6px] [border:1px_solid_#2c4234] [border-radius:5px] [color:#9bc7a4] [background:#19251d] [font-size:7px] [font-weight:700] [letter-spacing:.6px] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#71d195]"><i /> AVAILABLE</span></div>
            <h3>One home for every environment</h3>
            <p>Keep Development, Staging, Production and custom environments neatly separated. Spot keys that haven’t made it to staging yet.</p>
            <div className="feature-environments [display:flex] [flex-wrap:wrap] [gap:6px] [margin-top:17px] [&_.environment-chip]:[padding:5px_7px] [&_.environment-chip]:[font-size:8px]"><span className={`environment-chip dev ${environmentChipClass} text-[var(--primary)] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#57bf87] [&.stage_i]:[background:#d8a945] [&.prod_i]:[background:#dc6773] [&_b]:[color:inherit] [&_b]:[font-family:var(--mono)] [&_b]:[font-size:8px] [&_b]:[font-weight:400]`}><i /> Development <b>05</b></span><span className={`environment-chip stage ${environmentChipClass} text-[var(--tertiary)] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#57bf87] [&.stage_i]:[background:#d8a945] [&.prod_i]:[background:#dc6773] [&_b]:[color:inherit] [&_b]:[font-family:var(--mono)] [&_b]:[font-size:8px] [&_b]:[font-weight:400]`}><i /> Staging <b>04</b></span><span className={`environment-chip prod ${environmentChipClass} text-[var(--danger)] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#57bf87] [&.stage_i]:[background:#d8a945] [&.prod_i]:[background:#dc6773] [&_b]:[color:inherit] [&_b]:[font-family:var(--mono)] [&_b]:[font-size:8px] [&_b]:[font-weight:400]`}><i /> Production <b>03</b></span></div>
          </motion.article>
          <motion.article className="feature-card [min-height:220px] [padding:19px] [border:1px_solid_#292f39] [border-radius:10px] [background:radial-gradient(ellipse_at_2%_2%,_#17201c,_#13161e_57%)] [&_h3]:[margin:18px_0_6px] [&_h3]:[color:#e1e4eb] [&_h3]:[font-size:13px] [&_h3]:[font-weight:600] [&_>_p]:[max-width:475px] [&_>_p]:[margin:0] [&_>_p]:[color:#9098a5] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_h3]:[margin-top:14px] max-[720px]:[&_h3]:[font-size:12px] max-[720px]:[&_>_p]:[font-size:9px]" {...reveal}>
            <div className="feature-card-top [display:flex] [align-items:center] [justify-content:space-between]"><span className="feature-icon purple [width:35px] [height:35px] [display:grid] [place-items:center] [border:1px_solid_transparent] [border-radius:9px] [&.green]:[border-color:#345641] [&.green]:[color:#a4dfb8] [&.green]:[background:#1c2b21] [&.purple]:[border-color:#433958] [&.purple]:[color:#c4b1eb] [&.purple]:[background:#262136] [&.blue]:[border-color:#304558] [&.blue]:[color:#a1cce5] [&.blue]:[background:#1c2b37] [&.amber]:[border-color:#51432d] [&.amber]:[color:#dfc27e] [&.amber]:[background:#2a2419]"><Users size={18} /></span><span className="feature-live [display:inline-flex] [align-items:center] [gap:5px] [padding:4px_6px] [border:1px_solid_#2c4234] [border-radius:5px] [color:#9bc7a4] [background:#19251d] [font-size:7px] [font-weight:700] [letter-spacing:.6px] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#71d195]"><i /> AVAILABLE</span></div>
            <h3>Test personas, not sticky notes</h3>
            <p>Save test account roles, usernames, passwords and login URLs alongside your app’s keys.</p>
            <div className="persona-row [display:flex] [align-items:center] [gap:8px] [margin-top:16px] [padding:8px] [border:1px_solid_#2c303c] [border-radius:6px] [background:#171a23] [&_>_span:nth-child(2)]:[display:flex] [&_>_span:nth-child(2)]:[flex:1] [&_>_span:nth-child(2)]:[flex-direction:column] [&_>_span:nth-child(2)]:[gap:3px] [&_strong]:[color:#d4d7e0] [&_strong]:[font-size:8px] [&_strong]:[font-weight:600] [&_small]:[color:#858e9b] [&_small]:[font-size:7px]"><span className="persona-avatar [width:25px] [height:25px] [display:grid] [place-items:center] [border:1px_solid_#4a3c64] [border-radius:7px] [color:#d4c2fb] [background:#2d2440] [font-size:9px]">A</span><span><strong>Admin test user</strong><small>admin@staging.example</small></span><span className="persona-lock [color:#9ccea7]"><LockKeyhole size={13} /></span></div>
          </motion.article>
          <motion.article className="feature-card [min-height:220px] [padding:19px] [border:1px_solid_#292f39] [border-radius:10px] [background:radial-gradient(ellipse_at_2%_2%,_#17201c,_#13161e_57%)] [&_h3]:[margin:18px_0_6px] [&_h3]:[color:#e1e4eb] [&_h3]:[font-size:13px] [&_h3]:[font-weight:600] [&_>_p]:[max-width:475px] [&_>_p]:[margin:0] [&_>_p]:[color:#9098a5] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_h3]:[margin-top:14px] max-[720px]:[&_h3]:[font-size:12px] max-[720px]:[&_>_p]:[font-size:9px]" {...reveal}>
            <div className="feature-card-top [display:flex] [align-items:center] [justify-content:space-between]"><span className="feature-icon blue [width:35px] [height:35px] [display:grid] [place-items:center] [border:1px_solid_transparent] [border-radius:9px] [&.green]:[border-color:#345641] [&.green]:[color:#a4dfb8] [&.green]:[background:#1c2b21] [&.purple]:[border-color:#433958] [&.purple]:[color:#c4b1eb] [&.purple]:[background:#262136] [&.blue]:[border-color:#304558] [&.blue]:[color:#a1cce5] [&.blue]:[background:#1c2b37] [&.amber]:[border-color:#51432d] [&.amber]:[color:#dfc27e] [&.amber]:[background:#2a2419]"><ArrowDownToLine size={18} /></span><span className="feature-live [display:inline-flex] [align-items:center] [gap:5px] [padding:4px_6px] [border:1px_solid_#2c4234] [border-radius:5px] [color:#9bc7a4] [background:#19251d] [font-size:7px] [font-weight:700] [letter-spacing:.6px] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#71d195]"><i /> AVAILABLE</span></div>
            <h3>Move at the speed of paste</h3>
            <p>Import an existing `.env` file and export to `.env`, JSON or Docker arguments whenever you need them.</p>
            <div className="code-snippet [margin-top:15px] [padding:8px] [border:1px_solid_#29303a] [border-radius:6px] [color:#b4c5b9] [background:#0e1117] [font-family:var(--mono)] [font-size:7px] [line-height:1.9] [&_>_span]:[padding-right:8px] [&_>_span]:[color:#596472] [&_i]:[color:#91cfa1] [&_i]:[font-style:normal] [&_b]:[color:#8eb6d2] [&_b]:[font-weight:400]"><span>01</span> STRIPE_SECRET_KEY=<i>••••••••••</i><br /><span>02</span> API_BASE_URL=<b>https://api…</b></div>
          </motion.article>
          <motion.article className="feature-card feature-card-large feature-generator [min-height:220px] [padding:19px] [border:1px_solid_#292f39] [border-radius:10px] [background:radial-gradient(ellipse_at_2%_2%,_#17201c,_#13161e_57%)] [&_h3]:[margin:18px_0_6px] [&_h3]:[color:#e1e4eb] [&_h3]:[font-size:13px] [&_h3]:[font-weight:600] [&_>_p]:[max-width:475px] [&_>_p]:[margin:0] [&_>_p]:[color:#9098a5] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_h3]:[margin-top:14px] max-[720px]:[&_h3]:[font-size:12px] max-[720px]:[&_>_p]:[font-size:9px] [background:radial-gradient(ellipse_at_5%_0%,_#19241d,_#13161e_57%)]" {...reveal}>
            <div className="feature-card-top [display:flex] [align-items:center] [justify-content:space-between]"><span className="feature-icon amber [width:35px] [height:35px] [display:grid] [place-items:center] [border:1px_solid_transparent] [border-radius:9px] [&.green]:[border-color:#345641] [&.green]:[color:#a4dfb8] [&.green]:[background:#1c2b21] [&.purple]:[border-color:#433958] [&.purple]:[color:#c4b1eb] [&.purple]:[background:#262136] [&.blue]:[border-color:#304558] [&.blue]:[color:#a1cce5] [&.blue]:[background:#1c2b37] [&.amber]:[border-color:#51432d] [&.amber]:[color:#dfc27e] [&.amber]:[background:#2a2419]"><WandSparkles size={18} /></span><span className="feature-live [display:inline-flex] [align-items:center] [gap:5px] [padding:4px_6px] [border:1px_solid_#2c4234] [border-radius:5px] [color:#9bc7a4] [background:#19251d] [font-size:7px] [font-weight:700] [letter-spacing:.6px] [&_i]:[width:5px] [&_i]:[height:5px] [&_i]:[border-radius:50%] [&_i]:[background:#71d195]"><i /> AVAILABLE</span></div>
            <h3>Good habits, built into the flow</h3>
            <p>Generate strong passwords and keys. Production values ask before revealing or copying. The vault locks itself when you step away.</p>
            <div className="habit-pills [display:flex] [flex-wrap:wrap] [gap:6px] [margin-top:15px] [&_span]:[display:inline-flex] [&_span]:[align-items:center] [&_span]:[gap:5px] [&_span]:[padding:5px_7px] [&_span]:[border:1px_solid_#30383a] [&_span]:[border-radius:5px] [&_span]:[color:#a6b0ab] [&_span]:[background:#171d1b] [&_span]:[font-size:7px] [&_svg]:[color:#a2d5ae]"><span><WandSparkles size={12} /> Secure generator</span><span><Shield size={12} /> Prod guardrails</span><span><Command size={12} /> Quick search</span></div>
          </motion.article>
        </div>
      </section>

      <section className="public-section storage-section [max-width:1120px] [margin:0_auto] [padding:100px_36px] max-[950px]:[padding-right:27px] max-[950px]:[padding-left:27px] max-[720px]:[padding:69px_17px] [padding-top:85px]" id="storage">
        <motion.div className="section-heading [&_h2_>_span]:[color:#9de0c0] [max-width:565px] [margin:0_auto_39px] [text-align:center] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [&_>_p]:[max-width:480px] [&_>_p]:[margin:0_auto] [&_>_p]:[color:#8b93a0] [&_>_p]:[font-size:11px] [&_>_p]:[line-height:1.75] max-[720px]:[margin-bottom:27px] max-[720px]:[&_h2]:[font-size:30px] max-[720px]:[&_h2]:[letter-spacing:-1.2px] max-[720px]:[&_>_p]:[font-size:10px]" {...reveal}>
          <span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">YOUR DATA. YOUR CALL.</span>
          <h2>Three ways to<br /><span>keep it yours.</span></h2>
          <p>Choose Local, Storage vault, or Hybrid separately when creating each project. Local folder access depends on browser support.</p>
        </motion.div>
        <div className="storage-grid [display:grid] [grid-template-columns:repeat(3,_1fr)] [gap:10px] max-[720px]:[grid-template-columns:1fr] max-[720px]:[gap:8px]">
          <motion.article className="storage-card [position:relative] [min-height:265px] [padding:19px] [border:1px_solid_#292f3a] [border-radius:10px] [background:#12151c] [&.storage-featured]:[border-color:#42604c] [&.storage-featured]:[background:radial-gradient(ellipse_at_50%_0,_#1d2b22,_#12161a_75%)] [&.storage-featured]:[box-shadow:0_0_28px_#5abb7a0a] [&_h3]:[margin:0_0_7px] [&_h3]:[color:#e3e6ec] [&_h3]:[font-family:Manrope,_sans-serif] [&_h3]:[font-size:15px] [&_h3]:[letter-spacing:-.4px] [&_>_p]:[min-height:52px] [&_>_p]:[margin:0] [&_>_p]:[color:#8e96a2] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] [&_ul]:[display:grid] [&_ul]:[gap:8px] [&_ul]:[margin:16px_0_0] [&_ul]:[padding:13px_0_0] [&_ul]:[border-top:1px_solid_#282e38] [&_ul]:[list-style:none] [&_li]:[display:flex] [&_li]:[align-items:center] [&_li]:[gap:7px] [&_li]:[color:#a7b3aa] [&_li]:[font-size:8px] [&_li_svg]:[color:#8fd0a2] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_>_p]:[min-height:0] max-[720px]:[&_ul]:[gap:7px] max-[720px]:[&_ul]:[margin-top:12px]" {...reveal}><span className="storage-icon [width:34px] [height:34px] [display:grid] [place-items:center] [margin-bottom:13px] [border:1px_solid_#354c3c] [border-radius:9px] [color:#a2ddb3] [background:#1b2a20]"><Fingerprint size={19} /></span><span className="storage-tag [position:absolute] [top:27px] [right:15px] [color:#8d9b8e] [font-size:7px] [font-weight:700] [letter-spacing:.6px]">PRIVATE BY DEFAULT</span><h3>Local vault</h3><p>This project's encrypted vault stays in a folder you choose on this device.</p><ul><li><Check size={14} /> Files encrypted in your browser</li><li><Check size={14} /> Choose the folder when creating the project</li><li><Check size={14} /> No cloud copy for this project</li></ul></motion.article>
          <motion.article className="storage-card storage-featured [position:relative] [min-height:265px] [padding:19px] [border:1px_solid_#292f3a] [border-radius:10px] [background:#12151c] [&.storage-featured]:[border-color:#42604c] [&.storage-featured]:[background:radial-gradient(ellipse_at_50%_0,_#1d2b22,_#12161a_75%)] [&.storage-featured]:[box-shadow:0_0_28px_#5abb7a0a] [&_h3]:[margin:0_0_7px] [&_h3]:[color:#e3e6ec] [&_h3]:[font-family:Manrope,_sans-serif] [&_h3]:[font-size:15px] [&_h3]:[letter-spacing:-.4px] [&_>_p]:[min-height:52px] [&_>_p]:[margin:0] [&_>_p]:[color:#8e96a2] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] [&_ul]:[display:grid] [&_ul]:[gap:8px] [&_ul]:[margin:16px_0_0] [&_ul]:[padding:13px_0_0] [&_ul]:[border-top:1px_solid_#282e38] [&_ul]:[list-style:none] [&_li]:[display:flex] [&_li]:[align-items:center] [&_li]:[gap:7px] [&_li]:[color:#a7b3aa] [&_li]:[font-size:8px] [&_li_svg]:[color:#8fd0a2] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_>_p]:[min-height:0] max-[720px]:[&_ul]:[gap:7px] max-[720px]:[&_ul]:[margin-top:12px]" {...reveal}><span className="storage-icon [width:34px] [height:34px] [display:grid] [place-items:center] [margin-bottom:13px] [border:1px_solid_#354c3c] [border-radius:9px] [color:#a2ddb3] [background:#1b2a20]"><Database size={19} /></span><span className="storage-tag [position:absolute] [top:27px] [right:15px] [color:#8d9b8e] [font-size:7px] [font-weight:700] [letter-spacing:.6px]">PICK UP ANYWHERE</span><h3>Storage vault</h3><p>Keep this project's encrypted snapshot in your account to access it from another signed-in device.</p><ul><li><Check size={14} /> Server receives ciphertext only</li><li><Check size={14} /> No folder required</li><li><Check size={14} /> Unlock with your vault passphrase</li></ul></motion.article>
          <motion.article className="storage-card [position:relative] [min-height:265px] [padding:19px] [border:1px_solid_#292f3a] [border-radius:10px] [background:#12151c] [&.storage-featured]:[border-color:#42604c] [&.storage-featured]:[background:radial-gradient(ellipse_at_50%_0,_#1d2b22,_#12161a_75%)] [&.storage-featured]:[box-shadow:0_0_28px_#5abb7a0a] [&_h3]:[margin:0_0_7px] [&_h3]:[color:#e3e6ec] [&_h3]:[font-family:Manrope,_sans-serif] [&_h3]:[font-size:15px] [&_h3]:[letter-spacing:-.4px] [&_>_p]:[min-height:52px] [&_>_p]:[margin:0] [&_>_p]:[color:#8e96a2] [&_>_p]:[font-size:9px] [&_>_p]:[line-height:1.7] [&_ul]:[display:grid] [&_ul]:[gap:8px] [&_ul]:[margin:16px_0_0] [&_ul]:[padding:13px_0_0] [&_ul]:[border-top:1px_solid_#282e38] [&_ul]:[list-style:none] [&_li]:[display:flex] [&_li]:[align-items:center] [&_li]:[gap:7px] [&_li]:[color:#a7b3aa] [&_li]:[font-size:8px] [&_li_svg]:[color:#8fd0a2] max-[720px]:[min-height:0] max-[720px]:[padding:16px] max-[720px]:[&_>_p]:[min-height:0] max-[720px]:[&_ul]:[gap:7px] max-[720px]:[&_ul]:[margin-top:12px]" {...reveal}><span className="storage-icon [width:34px] [height:34px] [display:grid] [place-items:center] [margin-bottom:13px] [border:1px_solid_#354c3c] [border-radius:9px] [color:#a2ddb3] [background:#1b2a20]"><Shield size={19} /></span><span className="storage-tag [position:absolute] [top:27px] [right:15px] [color:#8d9b8e] [font-size:7px] [font-weight:700] [letter-spacing:.6px]">EXTRA RESILIENCE</span><h3>Hybrid</h3><p>Keep this project's encrypted vault in a chosen folder and sync its ciphertext to your account.</p><ul><li><Check size={14} /> Local encrypted file</li><li><Check size={14} /> Encrypted cloud copy</li><li><Check size={14} /> Choose folder during project creation</li></ul></motion.article>
        </div>
        <p className="storage-footnote [display:flex] [justify-content:center] [align-items:center] [gap:7px] [margin:16px_0_0] [color:#7e8793] [font-size:8px] [text-align:center] [&_svg]:[color:#94c9a2] max-[720px]:[align-items:flex-start] max-[720px]:[font-size:8px] max-[720px]:[line-height:1.6] max-[720px]:[&_svg]:[flex:0_0_14px]"><LockKeyhole size={14} /> Folder access uses your browser’s native permission prompt. Browsers do not reveal the full disk path to web apps.</p>
      </section>

      <section className="public-section security-section [max-width:1120px] [margin:0_auto] [padding:100px_36px] max-[950px]:[padding-right:27px] max-[950px]:[padding-left:27px] max-[720px]:[padding:69px_17px] [max-width:1150px] [padding-top:24px] [padding-bottom:70px] max-[720px]:[padding-top:5px]">
        <motion.div className="security-panel [&_h2_>_span]:[color:#9de0c0] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [position:relative] [min-height:316px] [display:grid] [grid-template-columns:1fr_1fr] [align-items:center] [overflow:hidden] [padding:38px_55px] [border:1px_solid_#2e3934] [border-radius:13px] [background:radial-gradient(ellipse_at_76%_48%,_#1b3024,_#141920_55%,_#13161c)] [&_h2]:[margin:12px_0] [&_h2]:[font-size:29px] max-[950px]:[padding-right:35px] max-[950px]:[padding-left:35px] max-[720px]:[&_h2]:[font-size:30px] max-[720px]:[&_h2]:[letter-spacing:-1.2px] max-[720px]:[grid-template-columns:1fr] max-[720px]:[gap:10px] max-[720px]:[padding:23px_20px_12px]" {...reveal}>
          <div className="security-panel-copy [position:relative] [z-index:1] [&_>_p]:[max-width:395px] [&_>_p]:[color:#939ba5] [&_>_p]:[font-size:10px] [&_>_p]:[line-height:1.75] max-[720px]:[&_>_p]:[font-size:9px]"><span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">PRIVACY BY DESIGN</span><h2>Your passphrase<br />never leaves the browser.</h2><p>DevVault encrypts your vault on your device before a storage vault ever receives it. PostgreSQL keeps ciphertext, not readable credentials.</p><div className="security-list [display:grid] [gap:9px] [margin-top:18px] [&_span]:[display:flex] [&_span]:[align-items:center] [&_span]:[gap:7px] [&_span]:[color:#aab9ad] [&_span]:[font-size:9px] [&_svg]:[color:#91d4a7]"><span><Check size={15} /> AES-256-GCM client-side encryption</span><span><Check size={15} /> PBKDF2 key derivation</span><span><Check size={15} /> No secrets in localStorage</span></div></div>
          <div className="security-visual [position:relative] [min-height:245px] [display:grid] [place-items:center] max-[720px]:[min-height:205px]"><div className="security-ring ring-outer [position:absolute] [border:1px_solid_#67bb8240] [border-radius:50%] [width:220px] [height:220px] max-[720px]:[width:175px] max-[720px]:[height:175px]" /><div className="security-ring ring-inner [position:absolute] [border:1px_solid_#67bb8240] [border-radius:50%] [width:156px] [height:156px] [border-style:dashed] [border-color:#75cb8e55] max-[720px]:[width:125px] max-[720px]:[height:125px]" /><div className="security-shield [z-index:1] [width:76px] [height:76px] [display:grid] [place-items:center] [border:1px_solid_#57946a] [border-radius:24px] [color:#b5ecc4] [background:linear-gradient(145deg,_#274b33,_#1b3224)] [box-shadow:0_0_65px_#72d88d2b] max-[720px]:[width:64px] max-[720px]:[height:64px] max-[720px]:[border-radius:20px]"><Shield size={38} /></div><span className="security-node node-a [position:absolute] [z-index:2] [width:34px] [height:34px] [display:grid] [place-items:center] [border:1px_solid_#40604a] [border-radius:10px] [color:#b3dbbb] [background:#1b2920] [top:22px] [left:25%] max-[720px]:[left:26%]"><LockKeyhole size={14} /></span><span className="security-node node-b [position:absolute] [z-index:2] [width:34px] [height:34px] [display:grid] [place-items:center] [border:1px_solid_#40604a] [border-radius:10px] [color:#b3dbbb] [background:#1b2920] [top:54px] [right:16%] [color:#a2cde0] [border-color:#38536a] [background:#1b2832] max-[720px]:[right:20%]"><Database size={14} /></span><span className="security-node node-c [position:absolute] [z-index:2] [width:34px] [height:34px] [display:grid] [place-items:center] [border:1px_solid_#40604a] [border-radius:10px] [color:#b3dbbb] [background:#1b2920] [bottom:19px] [left:28%] [color:#d1bbef] [border-color:#493d5f] [background:#262137] max-[720px]:[left:27%]"><KeyRound size={14} /></span><span className="security-caption [position:absolute] [right:0] [bottom:12px] [display:flex] [align-items:center] [gap:7px] [color:#9ba69e] [font-size:8px] [&_i]:[width:34px] [&_i]:[height:1px] [&_i]:[background:#59946b]">Your browser <i /> Encrypted vault</span></div>
        </motion.div>
      </section>

      <section className="public-section coverage-section [max-width:1120px] [margin:0_auto] [padding:100px_36px] max-[950px]:[padding-right:27px] max-[950px]:[padding-left:27px] max-[720px]:[padding:69px_17px] [padding-top:40px] max-[720px]:[padding-top:5px]" id="coverage">
        <motion.div className="section-heading [&_h2_>_span]:[color:#9de0c0] [max-width:565px] [margin:0_auto_39px] [text-align:center] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [&_>_p]:[max-width:480px] [&_>_p]:[margin:0_auto] [&_>_p]:[color:#8b93a0] [&_>_p]:[font-size:11px] [&_>_p]:[line-height:1.75] max-[720px]:[margin-bottom:27px] max-[720px]:[&_h2]:[font-size:30px] max-[720px]:[&_h2]:[letter-spacing:-1.2px] max-[720px]:[&_>_p]:[font-size:10px]" {...reveal}>
          <span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">SECURITY COVERAGE</span>
          <h2>More protection<br /><span>is on the roadmap.</span></h2>
          <p>These are planned areas of coverage, not protections currently provided by DevVault.</p>
        </motion.div>
        <div className="coverage-grid [display:grid] [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:10px] max-[720px]:[grid-template-columns:1fr] max-[720px]:[gap:8px]">
          {securityCoverage.map((item, index) => (
            <motion.article className="coverage-card [min-height:165px] [padding:17px] [border:1px_solid_#342f3d] [border-radius:9px] [background:linear-gradient(145deg,_#17151e,_#12151c_70%)] [&_.feature-icon]:[flex:0_0_35px] [&_h3]:[margin:15px_0_7px] [&_h3]:[color:#e1e4eb] [&_h3]:[font-size:11px] [&_h3]:[font-weight:600] [&_p]:[margin:0] [&_p]:[color:#9098a5] [&_p]:[font-size:9px] [&_p]:[line-height:1.7] max-[720px]:[min-height:0] max-[720px]:[padding:15px] max-[720px]:[&_h3]:[margin-top:12px]" key={item.title} {...reveal} transition={{ duration: .45, delay: index * .06 }}>
              <div className="coverage-card-top [display:flex] [align-items:center] [justify-content:space-between] [gap:10px]"><span className="feature-icon purple [width:35px] [height:35px] [display:grid] [place-items:center] [border:1px_solid_transparent] [border-radius:9px] [&.green]:[border-color:#345641] [&.green]:[color:#a4dfb8] [&.green]:[background:#1c2b21] [&.purple]:[border-color:#433958] [&.purple]:[color:#c4b1eb] [&.purple]:[background:#262136] [&.blue]:[border-color:#304558] [&.blue]:[color:#a1cce5] [&.blue]:[background:#1c2b37] [&.amber]:[border-color:#51432d] [&.amber]:[color:#dfc27e] [&.amber]:[background:#2a2419]">{item.icon}</span><span className="coming-chip [display:inline-flex] [padding:3px_5px] [border:1px_solid_#47405b] [border-radius:4px] [color:#b8a7e4] [background:#211e2c] [font-size:6px] [font-weight:700] [letter-spacing:.6px]">COMING SOON</span></div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="public-section roadmap-section [max-width:1120px] [margin:0_auto] [padding:100px_36px] max-[950px]:[padding-right:27px] max-[950px]:[padding-left:27px] max-[720px]:[padding:69px_17px] [padding-top:72px] max-[720px]:[padding-top:54px]" id="roadmap">
        <motion.div className="section-heading roadmap-heading [&_h2_>_span]:[color:#9de0c0] [max-width:565px] [margin:0_auto_39px] [text-align:center] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [&_>_p]:[max-width:480px] [&_>_p]:[margin:0_auto] [&_>_p]:[color:#8b93a0] [&_>_p]:[font-size:11px] [&_>_p]:[line-height:1.75] max-[720px]:[margin-bottom:27px] max-[720px]:[&_h2]:[font-size:30px] max-[720px]:[&_h2]:[letter-spacing:-1.2px] max-[720px]:[&_>_p]:[font-size:10px] [margin-bottom:30px]" {...reveal}>
          <span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">WHAT’S NEXT</span>
          <h2>Built in the open.<br /><span>More on the way.</span></h2>
          <p>The essentials work today. These features are on the roadmap and will be clearly marked until their required services are configured.</p>
        </motion.div>
        <div className="roadmap-grid [display:grid] [grid-template-columns:1fr_1fr] [gap:8px] max-[720px]:[grid-template-columns:1fr]">
          {roadmap.map((item, index) => (
            <motion.article className="roadmap-card [display:flex] [align-items:flex-start] [gap:12px] [padding:15px] [border:1px_solid_#2a303b] [border-radius:8px] [background:#12151c] [&_>_div]:[flex:1] [&_h3]:[margin:8px_0_4px] [&_h3]:[color:#dfe2e9] [&_h3]:[font-size:10px] [&_h3]:[font-weight:600] [&_p]:[margin:0] [&_p]:[color:#89919d] [&_p]:[font-size:8px] [&_p]:[line-height:1.6] [&_>_svg]:[margin-top:3px] [&_>_svg]:[color:#6f7885]" key={item.title} {...reveal} transition={{ duration: .45, delay: index * .06 }}>
              <span className="roadmap-number [padding-top:2px] [color:#718578] [font-family:var(--mono)] [font-size:9px]">0{index + 1}</span><div><span className="coming-chip [display:inline-flex] [padding:3px_5px] [border:1px_solid_#47405b] [border-radius:4px] [color:#b8a7e4] [background:#211e2c] [font-size:6px] [font-weight:700] [letter-spacing:.6px]">COMING SOON</span><h3>{item.title}</h3><p>{item.detail}</p></div><ArrowUpRight size={16} />
            </motion.article>
          ))}
        </div>
        <motion.div className="available-list [display:flex] [align-items:flex-start] [justify-content:space-between] [gap:20px] [margin-top:19px] [padding:16px_18px] [border:1px_solid_#2c4033] [border-radius:8px] [background:#151e18] [&_h3]:[margin:5px_0_0] [&_h3]:[color:#dbe7dc] [&_h3]:[font-size:10px] [&_h3]:[font-weight:600] [&_ul]:[display:grid] [&_ul]:[grid-template-columns:1fr_1fr] [&_ul]:[gap:8px_18px] [&_ul]:[margin:0] [&_ul]:[padding:0] [&_ul]:[list-style:none] [&_li]:[display:flex] [&_li]:[align-items:center] [&_li]:[gap:6px] [&_li]:[color:#a5b3a8] [&_li]:[font-size:8px] [&_li_svg]:[color:#8ed3a2] max-[720px]:[flex-direction:column] max-[720px]:[gap:12px] max-[720px]:[padding:14px] max-[720px]:[&_ul]:[width:100%] max-[720px]:[&_ul]:[gap:8px] max-[390px]:[&_ul]:[grid-template-columns:1fr]" {...reveal}>
          <div><span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">AVAILABLE TODAY</span><h3>The useful stuff is ready.</h3></div>
          <ul>{available.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>
        </motion.div>
      </section>

      <section className="public-cta [&_h2_>_span]:[color:#9de0c0] [&_h2]:[margin:12px_0_10px] [&_h2]:[color:#e9ebf0] [&_h2]:[font-family:Manrope,_sans-serif] [&_h2]:[font-size:37px] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-1.7px] [&_h2]:[line-height:1.17] [position:relative] [padding:66px_24px_74px] [border-top:1px_solid_#222831] [border-bottom:1px_solid_#222831] [background:radial-gradient(ellipse_at_50%_100%,_#1a2a20,_#101319_70%)] [text-align:center] [&_h2]:[margin:10px_0] [&_h2]:[font-size:35px] [&_p]:[margin:0_0_18px] [&_p]:[color:#929aa6] [&_p]:[font-size:10px] max-[720px]:[padding:54px_18px_59px] max-[720px]:[&_h2]:[font-size:30px]">
        <motion.div {...reveal}><span className="public-eyebrow [color:#91c79f] [font-size:8px] [font-weight:700] [letter-spacing:1.3px]">READY WHEN YOU ARE</span><h2>Give your secrets<br /><span>a better home.</span></h2><p>Create your account, then choose storage separately for each project.</p><button type="button" className={`button button-primary hero-cta ${buttonClass} ${primaryButtonClass} min-h-[41px] px-4 text-[11px]`} onClick={onRegister}>Create your vault <ArrowRight size={16} /></button></motion.div>
      </section>

      <footer className="public-footer [min-height:72px] [display:flex] [align-items:center] [justify-content:space-between] [gap:16px] [max-width:1180px] [margin:auto] [padding:0_24px] [&_.brand]:[font-size:15px] [&_.brand-mark]:[width:26px] [&_.brand-mark]:[height:26px] [&_.brand-mark]:[border-radius:8px] [&_>_span]:[color:#7d8693] [&_>_span]:[font-size:8px] [&_>_div]:[display:flex] [&_>_div]:[gap:13px] [&_button]:[display:inline-flex] [&_button]:[align-items:center] [&_button]:[gap:5px] [&_button]:[padding:4px_0] [&_button]:[border:0] [&_button]:[color:#a1a9b5] [&_button]:[background:transparent] [&_button]:[font-size:8px] [&_button]:[cursor:pointer] [&_button:hover]:[color:#b0e8c2] max-[720px]:[min-height:67px] max-[720px]:[flex-wrap:wrap] max-[720px]:[justify-content:space-between] max-[720px]:[padding:10px_15px] max-[720px]:[&_>_span]:[display:none]"><a className={`brand public-brand ${brandClass} text-[15px] max-[720px]:text-base`} href="/"><span className={`brand-mark ${brandMarkClass} size-[26px] rounded-lg`}><img className='block size-full rounded-[inherit] object-cover' src="/app-icon.svg" alt="" /></span><span>devvault<span className="brand-dot text-[var(--primary)]">.</span></span></a><span>Built for developers. Your vault stays yours.</span><div><button type="button" onClick={onLogin}>Sign in</button><button type="button" onClick={onRegister}>Create account <ArrowRight size={13} /></button></div></footer>
    </main>
  )
}
