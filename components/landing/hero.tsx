import AccountActions from "./accountActions";

export default function Hero({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-16 pb-12">
      <h1 className="max-w-3xl text-4xl leading-tight font-semibold sm:text-6xl">
        From a certificate PDF to a clear answer: are we covered?
      </h1>
      <p className="text-body mt-5 max-w-2xl text-lg">
        Upload it, check what the AI read, and your small business sees what is covered, missing or
        running out.
      </p>
      <div className="mt-8">
        <AccountActions loggedIn={loggedIn} />
      </div>
    </section>
  );
}
