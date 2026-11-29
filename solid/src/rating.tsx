import type { ComponentProps } from "@solidjs/web"
import { Rating as RatingRoot, RatingItem } from "@ui-sdk/solid/rating"

function Rating(props: ComponentProps<typeof RatingRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <RatingRoot {...props} />
  return (
    <RatingRoot {...props}>
      <RatingItem />
    </RatingRoot>
  )
}

export { Rating, RatingItem }
export { createRatingController } from "@ui-sdk/solid/rating"
