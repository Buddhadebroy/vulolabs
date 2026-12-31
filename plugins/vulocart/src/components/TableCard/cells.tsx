import type { ReactNode } from 'react';
import { BadgeComponent, statusLook, type EntityCellDetail } from '@zyra/components';

/** The small line of a record: the values that are there, as "Ada Lovelace · ada@example.com". */
export const detailsOf = ( ...values: ReactNode[] ): EntityCellDetail[] => values.filter( Boolean ).map( ( text ) => ( { text } ) );

/** A status as a coloured dot and a word. Takes the status's own key and its wording. */
export const statusBadge = ( status: string, text: string ) => <BadgeComponent text={ text } { ...statusLook( status ) } />;

/** What kind of record it is, or how many things it holds: a quiet gray pill beside the name. */
export const kindBadge = ( text: string ) => <BadgeComponent color="gray" text={ text } />;
