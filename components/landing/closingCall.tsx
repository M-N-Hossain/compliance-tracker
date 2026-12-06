import AccountActions from "./accountActions";

export default function ClosingCall({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section id="get-started" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-16 text-center">
      <h2 className="text-2xl font-semibold">Start with your first certificate</h2>
      <div className="mt-6">
        <AccountActions loggedIn={loggedIn} center />
      </div>
    </section>
  );
}
