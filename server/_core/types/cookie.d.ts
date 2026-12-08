/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
declare module "cookie" {
  export function parse(
    str: string,
    options?: Record<string, unknown>
  ): Record<string, string>;
}
