/**
 * An address that may break before the @ when it can't fit on one line at
 * the smallest size (a long address on a narrow screen). <wbr> isn't copied
 * with the text.
 */
export function EmailAddress({ address }: { address: string }) {
  const at = address.indexOf("@");
  if (at < 1) return address;
  return (
    <>
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </>
  );
}
