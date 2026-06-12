import { Layout, Heading, Paragraph } from "./components/Layout";

interface Reeng3DirectProps {
  name?: string;
  userId?: string;
  unsubscribeSig?: string;
}

export function Reeng3Direct({ name: _name, userId, unsubscribeSig }: Reeng3DirectProps) {
  return (
    <Layout preview="If something stopped you, I'd like to know." promotional userId={userId} unsubscribeSig={unsubscribeSig}>
      <Heading>Is something broken?</Heading>

      <Paragraph>
        You signed up for SplitPost a few weeks ago and haven&apos;t run a
        generation yet. I&apos;m writing because I&apos;d like to know if something
        stopped you.
      </Paragraph>
      <Paragraph>
        If the signup flow was confusing, if you couldn&apos;t figure out where
        to start, if the landing page promised something the product didn&apos;t
        deliver, that&apos;s useful feedback. Hit reply and tell me. This goes
        to my inbox, not a support queue.
      </Paragraph>
      <Paragraph>
        If the timing just wasn&apos;t right, no worries. Your account isn&apos;t
        going anywhere.
      </Paragraph>
      <Paragraph>
        James
      </Paragraph>
    </Layout>
  );
}

export default Reeng3Direct;
