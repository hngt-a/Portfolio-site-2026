export function MarkdownBody({ html }: { html: string }) {
    return <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />
}
